using System;
using System.Collections.Generic;
using System.Linq;

namespace SfsPower
{
    public sealed class Antenna
    {
        public string Id;
        /// <summary>Rated range. Link range between two antennas is sqrt(rangeA * rangeB).</summary>
        public double Range;
        /// <summary>Relays can forward other vessels' traffic; plain antennas only link themselves.</summary>
        public bool IsRelay;
        public bool Enabled = true;
        /// <summary>Set false when the antenna's power consumer is browned out.</summary>
        public bool Powered = true;
        public bool Active => Enabled && Powered && Range > 0;
    }

    public sealed class SignalNode
    {
        public string Id;
        public Vec2 Position;
        public bool IsGroundStation;
        public bool IsCrewed;
        public bool HasProbeCore;
        public readonly List<Antenna> Antennas = new List<Antenna>();

        public double BestRange => Antennas.Where(a => a.Active).Select(a => a.Range).DefaultIfEmpty(0).Max();
        public bool CanRelay => IsGroundStation || Antennas.Any(a => a.Active && a.IsRelay);
    }

    public sealed class SignalResult
    {
        public bool Connected;
        public int Hops;
        public double PathLength;
        public double DelaySeconds;
        /// <summary>Weakest link on the path, 0..1.</summary>
        public double Strength;
        public List<string> Path = new List<string>();
    }

    public static class SignalNetwork
    {
        public static double LinkRange(SignalNode a, SignalNode b) => Math.Sqrt(a.BestRange * b.BestRange);

        public static bool LinkExists(SignalNode a, SignalNode b, IReadOnlyList<Body> bodies, out double strength)
        {
            strength = 0;
            double range = LinkRange(a, b);
            double d = Vec2.Distance(a.Position, b.Position);
            if (range <= 0 || d > range) return false;
            if (!Geometry.LineOfSight(a.Position, b.Position, bodies)) return false;
            strength = Math.Max(0, Math.Min(1, 1.0 - d / range));
            return true;
        }

        /// <summary>Shortest connected path from any ground station to every node (Dijkstra by distance).
        /// Only ground stations and relay nodes forward traffic.</summary>
        public static Dictionary<string, SignalResult> Evaluate(IReadOnlyList<SignalNode> nodes, IReadOnlyList<Body> bodies, double signalSpeed)
        {
            var dist = nodes.ToDictionary(n => n.Id, n => double.PositiveInfinity);
            var strength = nodes.ToDictionary(n => n.Id, n => 1.0);
            var prev = new Dictionary<string, string>();
            var done = new HashSet<string>();
            foreach (var g in nodes.Where(n => n.IsGroundStation)) dist[g.Id] = 0;

            while (true)
            {
                SignalNode u = nodes.Where(n => !done.Contains(n.Id) && !double.IsPositiveInfinity(dist[n.Id]))
                                    .OrderBy(n => dist[n.Id]).FirstOrDefault();
                if (u == null) break;
                done.Add(u.Id);
                if (!u.CanRelay) continue; // endpoints don't forward
                foreach (var v in nodes)
                {
                    if (done.Contains(v.Id) || v.IsGroundStation) continue;
                    if (!LinkExists(u, v, bodies, out double st)) continue;
                    double nd = dist[u.Id] + Vec2.Distance(u.Position, v.Position);
                    if (nd < dist[v.Id]) { dist[v.Id] = nd; prev[v.Id] = u.Id; strength[v.Id] = Math.Min(strength[u.Id], st); }
                }
            }

            var result = new Dictionary<string, SignalResult>();
            foreach (var n in nodes)
            {
                var r = new SignalResult();
                if (!double.IsPositiveInfinity(dist[n.Id]))
                {
                    r.Connected = true;
                    r.PathLength = dist[n.Id];
                    r.DelaySeconds = signalSpeed > 0 ? r.PathLength / signalSpeed : 0;
                    r.Strength = n.IsGroundStation ? 1 : strength[n.Id];
                    var cur = n.Id; r.Path.Add(cur);
                    while (prev.TryGetValue(cur, out var p)) { r.Path.Add(p); cur = p; }
                    r.Path.Reverse(); r.Hops = r.Path.Count - 1;
                }
                result[n.Id] = r;
            }
            return result;
        }

        /// <summary>Crewed vessels always keep control; probes need a ground link when the setting is on.</summary>
        public static bool HasControl(SignalNode node, SignalResult result, PowerSettings s)
        {
            if (!s.SignalEnabled || !s.SignalRequiredForProbes) return true;
            if (node.IsCrewed) return true;
            return result != null && result.Connected;
        }
    }
}
