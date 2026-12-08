using System;
using System.Collections.Generic;
using System.Linq;

namespace SfsPower
{
    public enum GeneratorKind { Solar, Rtg, FuelCell }

    public sealed class Generator
    {
        public string Id;
        public GeneratorKind Kind;
        public double MaxOutputW;
        public bool Enabled = true;

        // Solar
        public bool Deployed = true;
        /// <summary>Tracking panels always face the sun; fixed panels use NormalAngle (world radians).</summary>
        public bool Tracking;
        public double NormalAngle;

        // RTG: output halves every HalfLifeSeconds.
        public double HalfLifeSeconds = 87.7 * 365.25 * 86400; // Pu-238
        public double AgeSeconds;

        // Fuel cell: burns FuelKg at KgPerWh while producing.
        public double FuelKg;
        public double KgPerWh = 0.0005;

        public double OutputW(SunLight sun, double solarMultiplier)
        {
            if (!Enabled) return 0;
            switch (Kind)
            {
                case GeneratorKind.Solar:
                    if (!Deployed) return 0;
                    double cos = Tracking ? 1.0 : Math.Max(0, Math.Cos(sun.DirectionAngle - NormalAngle));
                    return MaxOutputW * sun.Flux * cos * solarMultiplier;
                case GeneratorKind.Rtg:
                    return MaxOutputW * Math.Pow(0.5, AgeSeconds / HalfLifeSeconds);
                default: // FuelCell
                    return FuelKg > 0 ? MaxOutputW : 0;
            }
        }
    }

    public sealed class Battery
    {
        public string Id;
        public double CapacityWh;
        public double StoredWh;
        public double MaxChargeW = double.PositiveInfinity;
        public double MaxDischargeW = double.PositiveInfinity;
        public double Fraction => CapacityWh <= 0 ? 0 : StoredWh / CapacityWh;
    }

    public sealed class Consumer
    {
        public string Id;
        public double DrawW;
        /// <summary>0 = most important (life support, probe core); higher numbers are shed first.</summary>
        public int Priority = 5;
        public bool Enabled = true;
        /// <summary>0..1, e.g. RCS only draws while firing.</summary>
        public double Duty = 1.0;
        /// <summary>Output of the last Step: fraction of that step the consumer was powered.</summary>
        public double PoweredFraction = 1.0;
        public double DemandW(double mult) => Enabled ? DrawW * Duty * mult : 0;
    }

    public readonly struct PowerReport
    {
        public readonly double GeneratedW, DemandW, SuppliedW, StoredWh, CapacityWh;
        public readonly bool Brownout;
        public PowerReport(double g, double d, double s, double st, double cap, bool b)
        { GeneratedW = g; DemandW = d; SuppliedW = s; StoredWh = st; CapacityWh = cap; Brownout = b; }
    }

    /// <summary>
    /// Power grid of one vessel. Conditions are treated as constant inside one Step, and the battery
    /// running empty/full mid-step is handled exactly, so large time-warp steps stay correct.
    /// </summary>
    public sealed class PowerNetwork
    {
        public readonly List<Generator> Generators = new List<Generator>();
        public readonly List<Battery> Batteries = new List<Battery>();
        public readonly List<Consumer> Consumers = new List<Consumer>();

        const double WhPerWs = 1.0 / 3600.0;

        public PowerReport Step(double dt, SunLight sun, PowerSettings s)
        {
            if (!s.PowerEnabled || dt <= 0)
            {
                foreach (var c in Consumers) c.PoweredFraction = 1;
                return Report(0, 0, 0, false);
            }

            double gen = 0;
            foreach (var g in Generators) gen += g.OutputW(sun, s.SolarMultiplier);

            var active = Consumers.Where(c => c.DemandW(s.ConsumptionMultiplier) > 0).OrderBy(c => c.Priority).ToList();
            double demand = active.Sum(c => c.DemandW(s.ConsumptionMultiplier));

            double stored = Batteries.Sum(b => b.StoredWh);
            double maxDischarge = Batteries.Sum(b => b.StoredWh > 0 ? b.MaxDischargeW : 0);

            // Phase 1: batteries can still discharge.
            double avail1 = gen + (stored > 0 ? maxDischarge : 0);
            double served1 = Serve(active, avail1, s.ConsumptionMultiplier, out var powered1);
            double net1 = served1 - gen; // >0 discharging, <0 charging
            double t1 = dt;
            if (net1 > 0)
            {
                double tEmpty = stored / (net1 * WhPerWs);
                t1 = Math.Min(dt, tEmpty);
            }
            double t2 = dt - t1;

            double served2 = 0;
            HashSet<Consumer> powered2 = null;
            double net2 = 0;
            if (t2 > 0)
            {
                served2 = Serve(active, gen, s.ConsumptionMultiplier, out powered2); // batteries empty
                net2 = served2 - gen; // <= 0, leftover generation may recharge a little
            }

            // Apply battery energy change (Wh) and clamp to capacity.
            ApplyBattery(-net1, t1);
            if (t2 > 0 && net2 < 0) ApplyBattery(-net2, t2);

            // Fuel cells burn fuel while running.
            foreach (var g in Generators)
            {
                if (g.Kind == GeneratorKind.FuelCell && g.Enabled && g.FuelKg > 0)
                    g.FuelKg = Math.Max(0, g.FuelKg - g.MaxOutputW * dt * WhPerWs * g.KgPerWh);
                if (g.Kind == GeneratorKind.Rtg) g.AgeSeconds += dt;
            }

            bool brown = false;
            foreach (var c in Consumers) c.PoweredFraction = 1;
            foreach (var c in active)
            {
                double f = (t1 * (powered1.Contains(c) ? 1 : 0) + t2 * (powered2 != null && powered2.Contains(c) ? 1 : 0)) / dt;
                c.PoweredFraction = f;
                if (f < 0.999) brown = true;
            }
            double supplied = (served1 * t1 + served2 * t2) / dt;
            return Report(gen, demand, supplied, brown);
        }

        // Greedy by priority: a consumer is powered if its full demand still fits.
        static double Serve(List<Consumer> sorted, double available, double mult, out HashSet<Consumer> powered)
        {
            powered = new HashSet<Consumer>();
            double used = 0;
            foreach (var c in sorted)
            {
                double d = c.DemandW(mult);
                if (used + d <= available + 1e-9) { used += d; powered.Add(c); }
            }
            return used;
        }

        // powerW > 0 charges, < 0 discharges, for `seconds`; spread across batteries proportionally.
        void ApplyBattery(double powerW, double seconds)
        {
            if (Batteries.Count == 0 || powerW == 0 || seconds <= 0) return;
            if (powerW > 0)
            {
                double room = Batteries.Sum(b => b.CapacityWh - b.StoredWh);
                double rateW = Math.Min(powerW, Batteries.Sum(b => b.MaxChargeW));
                double add = Math.Min(rateW * seconds * WhPerWs, room);
                if (add <= 0) return;
                foreach (var b in Batteries) b.StoredWh += add * ((b.CapacityWh - b.StoredWh) / room);
            }
            else
            {
                double have = Batteries.Sum(b => b.StoredWh);
                double take = Math.Min(-powerW * seconds * WhPerWs, have);
                if (take <= 0) return;
                foreach (var b in Batteries) b.StoredWh -= take * (b.StoredWh / have);
            }
        }

        PowerReport Report(double gen, double demand, double supplied, bool brown) =>
            new PowerReport(gen, demand, supplied, Batteries.Sum(b => b.StoredWh), Batteries.Sum(b => b.CapacityWh), brown);
    }
}
