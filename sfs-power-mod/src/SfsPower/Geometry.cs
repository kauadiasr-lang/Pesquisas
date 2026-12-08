using System;
using System.Collections.Generic;

namespace SfsPower
{
    /// <summary>2D double vector. SFS is a 2D game, so the whole core is 2D.</summary>
    public readonly struct Vec2
    {
        public readonly double X, Y;
        public Vec2(double x, double y) { X = x; Y = y; }
        public static Vec2 operator +(Vec2 a, Vec2 b) => new Vec2(a.X + b.X, a.Y + b.Y);
        public static Vec2 operator -(Vec2 a, Vec2 b) => new Vec2(a.X - b.X, a.Y - b.Y);
        public static Vec2 operator *(Vec2 a, double k) => new Vec2(a.X * k, a.Y * k);
        public double Dot(Vec2 o) => X * o.X + Y * o.Y;
        public double Length => Math.Sqrt(X * X + Y * Y);
        public double Angle => Math.Atan2(Y, X);
        public static double Distance(Vec2 a, Vec2 b) => (a - b).Length;
    }

    /// <summary>A celestial body: star (light source) or planet/moon (occluder of light and radio).</summary>
    public sealed class Body
    {
        public string Name;
        public Vec2 Position;
        public double Radius;
        public bool IsStar;
        public Body(string name, Vec2 position, double radius, bool isStar = false)
        { Name = name; Position = position; Radius = radius; IsStar = isStar; }
    }

    public static class Geometry
    {
        /// <summary>
        /// True if the open segment a-b passes through the interior of the circle.
        /// A small tolerance keeps things sitting exactly on the surface (ground stations, landed rockets)
        /// from being blocked by their own planet.
        /// </summary>
        public static bool SegmentBlockedByCircle(Vec2 a, Vec2 b, Vec2 center, double radius)
        {
            Vec2 ab = b - a;
            double len2 = ab.Dot(ab);
            double t = len2 <= 0 ? 0 : Math.Max(0, Math.Min(1, (center - a).Dot(ab) / len2));
            Vec2 closest = a + ab * t;
            return Vec2.Distance(closest, center) < radius * (1 - 1e-6);
        }

        public static bool LineOfSight(Vec2 a, Vec2 b, IReadOnlyList<Body> bodies, Body ignore = null)
        {
            for (int i = 0; i < bodies.Count; i++)
            {
                Body body = bodies[i];
                if (body == ignore) continue;
                if (SegmentBlockedByCircle(a, b, body.Position, body.Radius)) return false;
            }
            return true;
        }
    }
}
