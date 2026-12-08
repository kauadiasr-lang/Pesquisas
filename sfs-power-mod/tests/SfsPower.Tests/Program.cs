using System;
using System.Collections.Generic;
using SfsPower;

static class T
{
    static int fails, runs;
    static void Check(bool ok, string name) { runs++; if (!ok) { fails++; Console.WriteLine("FAIL: " + name); } else Console.WriteLine("ok:   " + name); }
    static bool Near(double a, double b, double tol = 1e-6) => Math.Abs(a - b) <= tol * Math.Max(1, Math.Abs(b));

    static int Main()
    {
        var sun = new Body("Sun", new Vec2(0, 0), 1e8, true);
        var planet = new Body("Home", new Vec2(1e9, 0), 6e6);
        var bodies = new List<Body> { sun, planet };
        double REF = 1e9;
        var S = new PowerSettings { SolarReferenceDistance = REF, SignalSpeed = 3e8 };

        // --- Solar ---
        var l1 = Solar.Sample(new Vec2(0, 2e9), bodies, REF); // off the planet's shadow axis
        Check(Near(l1.Flux, 0.25), "flux at 2x reference distance is 1/4");
        var shadow = Solar.Sample(new Vec2(1e9 + 1e7, 0), bodies, REF); // behind the planet
        Check(shadow.Flux == 0, "planet shadow blocks sunlight");
        var side = Solar.Sample(new Vec2(1e9, 1e7), bodies, REF);
        Check(side.Flux > 0.9, "point beside the planet is lit");

        var panel = new Generator { Kind = GeneratorKind.Solar, MaxOutputW = 100, NormalAngle = Math.PI }; // faces the sun at origin
        Check(Near(panel.OutputW(new SunLight(1, Math.PI), 1), 100), "panel facing the sun gives full output");
        panel.NormalAngle = 0;
        Check(panel.OutputW(new SunLight(1, Math.PI), 1) == 0, "panel facing away gives 0");
        panel.Tracking = true;
        Check(Near(panel.OutputW(new SunLight(1, Math.PI), 1), 100), "tracking panel ignores orientation");
        panel.Tracking = false; panel.Deployed = false; panel.NormalAngle = Math.PI;
        Check(panel.OutputW(new SunLight(1, Math.PI), 1) == 0, "retracted panel gives 0");

        // --- Power: charge / discharge ---
        var net = new PowerNetwork();
        net.Generators.Add(new Generator { Id = "sp", Kind = GeneratorKind.Solar, MaxOutputW = 100, Tracking = true });
        net.Batteries.Add(new Battery { Id = "b", CapacityWh = 100, StoredWh = 0 });
        net.Consumers.Add(new Consumer { Id = "core", DrawW = 20, Priority = 0 });
        var full = new SunLight(1, 0);
        var r = net.Step(3600, full, S); // +80 W surplus for 1h -> 80 Wh
        Check(Near(net.Batteries[0].StoredWh, 80), "surplus charges battery (80 Wh)");
        Check(!r.Brownout, "no brownout with surplus");
        net.Step(3600, full, S);
        Check(Near(net.Batteries[0].StoredWh, 100), "battery clamps at capacity");

        // --- Eclipse: battery drains, then brownout by priority ---
        var dark = new SunLight(0, 0);
        net.Consumers.Add(new Consumer { Id = "lights", DrawW = 80, Priority = 9 });
        r = net.Step(3600, dark, S); // demand 100 W, 100 Wh stored -> exactly enough
        Check(Near(net.Batteries[0].StoredWh, 0, 1e-6) && !r.Brownout, "battery exactly covers 1h of eclipse");
        r = net.Step(3600, dark, S);
        Check(r.Brownout, "brownout when battery empty and no generation");
        Check(net.Consumers[0].PoweredFraction == 0, "with zero generation everything is off");

        // --- Priority shedding with partial generation ---
        net = new PowerNetwork();
        net.Generators.Add(new Generator { Kind = GeneratorKind.Rtg, MaxOutputW = 30 });
        net.Consumers.Add(new Consumer { Id = "core", DrawW = 20, Priority = 0 });
        net.Consumers.Add(new Consumer { Id = "lights", DrawW = 20, Priority = 9 });
        r = net.Step(10, dark, S);
        Check(net.Consumers[0].PoweredFraction == 1 && net.Consumers[1].PoweredFraction == 0, "low priority consumer is shed first");
        Check(r.Brownout, "brownout flagged when something is shed");

        // --- Mid-step battery depletion (time warp) ---
        net = new PowerNetwork();
        net.Batteries.Add(new Battery { CapacityWh = 100, StoredWh = 50 });
        net.Consumers.Add(new Consumer { Id = "c", DrawW = 100 });
        r = net.Step(3600, dark, S); // battery lasts 30 min of the 60 min step
        Check(Near(net.Consumers[0].PoweredFraction, 0.5), "powered for exactly half of a warp step");
        Check(Near(net.Batteries[0].StoredWh, 0, 1e-6), "battery ends empty after warp step");

        // --- Charge rate limit ---
        net = new PowerNetwork();
        net.Generators.Add(new Generator { Kind = GeneratorKind.Rtg, MaxOutputW = 1000 });
        net.Batteries.Add(new Battery { CapacityWh = 1000, StoredWh = 0, MaxChargeW = 100 });
        net.Step(3600, dark, S);
        Check(Near(net.Batteries[0].StoredWh, 100), "charge rate limit respected");

        // --- RTG decay, fuel cell ---
        var rtg = new Generator { Kind = GeneratorKind.Rtg, MaxOutputW = 100, HalfLifeSeconds = 1000, AgeSeconds = 1000 };
        Check(Near(rtg.OutputW(dark, 1), 50), "RTG output halves after one half-life");
        net = new PowerNetwork();
        net.Generators.Add(new Generator { Kind = GeneratorKind.FuelCell, MaxOutputW = 100, FuelKg = 0.01, KgPerWh = 0.001 });
        net.Consumers.Add(new Consumer { DrawW = 50 });
        net.Step(3600, dark, S); // 100 Wh * 0.001 = 0.1 kg requested, only 0.01 available
        Check(net.Generators[0].FuelKg == 0, "fuel cell consumes fuel and bottoms out at 0");

        // --- Settings ---
        net = new PowerNetwork();
        net.Consumers.Add(new Consumer { DrawW = 1000 });
        net.Step(10, dark, PowerSettings.ForDifficulty(PowerDifficulty.Off));
        Check(net.Consumers[0].PoweredFraction == 1, "difficulty Off disables the whole power system");

        // --- Signal ---
        var gs = new SignalNode { Id = "KSC", IsGroundStation = true, Position = new Vec2(1e9 + 6e6, 0) };
        gs.Antennas.Add(new Antenna { Range = 1e11, IsRelay = true });
        var probeNear = new SignalNode { Id = "probe", HasProbeCore = true, Position = new Vec2(1e9 + 3e7, 0) };
        probeNear.Antennas.Add(new Antenna { Range = 1e8 });
        var nodes = new List<SignalNode> { gs, probeNear };
        var res = SignalNetwork.Evaluate(nodes, bodies, S.SignalSpeed);
        Check(res["probe"].Connected && res["probe"].Hops == 1, "probe above ground station connects");
        Check(Near(res["probe"].DelaySeconds, (3e7 - 6e6) / 3e8), "signal delay = distance / speed");

        var probeBehind = new SignalNode { Id = "far", HasProbeCore = true, Position = new Vec2(1e9 - 3e7, 0) };
        probeBehind.Antennas.Add(new Antenna { Range = 1e8 });
        res = SignalNetwork.Evaluate(new List<SignalNode> { gs, probeBehind }, bodies, S.SignalSpeed);
        Check(!res["far"].Connected, "planet blocks line of sight");
        Check(!SignalNetwork.HasControl(probeBehind, res["far"], S), "probe without signal loses control");
        probeBehind.IsCrewed = true;
        Check(SignalNetwork.HasControl(probeBehind, res["far"], S), "crewed vessel keeps control without signal");
        probeBehind.IsCrewed = false;

        // Relay around the planet
        var relay = new SignalNode { Id = "relay", Position = new Vec2(1e9 + 2e7, 5e7) } /* above the station horizon */;
        relay.Antennas.Add(new Antenna { Range = 1e9, IsRelay = true });
        res = SignalNetwork.Evaluate(new List<SignalNode> { gs, relay, probeBehind }, bodies, S.SignalSpeed);
        Check(res["far"].Connected && res["far"].Hops == 2 && res["far"].Path[1] == "relay", "relay reaches the far side of the planet");

        // Non-relay antenna must not forward
        relay.Antennas[0].IsRelay = false;
        res = SignalNetwork.Evaluate(new List<SignalNode> { gs, relay, probeBehind }, bodies, S.SignalSpeed);
        Check(res["relay"].Connected && !res["far"].Connected, "non-relay vessels do not forward traffic");

        // Unpowered antenna drops the link
        probeNear.Antennas[0].Powered = false;
        res = SignalNetwork.Evaluate(nodes, bodies, S.SignalSpeed);
        Check(!res["probe"].Connected, "unpowered antenna cannot link");

        Console.WriteLine($"\n{runs - fails}/{runs} passed");
        return fails == 0 ? 0 : 1;
    }
}
