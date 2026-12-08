using System;
using System.Collections.Generic;

namespace SfsPower
{
    /// <summary>Sunlight seen by a point, derived from the stars and planets in the system.</summary>
    public readonly struct SunLight
    {
        /// <summary>Relative flux: 1.0 at the reference distance, 0 in shadow.</summary>
        public readonly double Flux;
        /// <summary>World angle (radians) of the direction towards the dominant visible star.</summary>
        public readonly double DirectionAngle;
        public SunLight(double flux, double directionAngle) { Flux = flux; DirectionAngle = directionAngle; }
    }

    public static class Solar
    {
        /// <summary>Inverse-square flux summed over every star in line of sight; planets cast shadows.</summary>
        public static SunLight Sample(Vec2 position, IReadOnlyList<Body> bodies, double referenceDistance)
        {
            double total = 0, bestFlux = 0, bestAngle = 0;
            for (int i = 0; i < bodies.Count; i++)
            {
                Body star = bodies[i];
                if (!star.IsStar) continue;
                Vec2 toStar = star.Position - position;
                double d = toStar.Length;
                if (d <= star.Radius) continue; // inside the star: ignore
                // Shadows: every non-star body between the point and this star blocks it.
                bool lit = true;
                for (int j = 0; j < bodies.Count && lit; j++)
                {
                    Body b = bodies[j];
                    if (b.IsStar) continue;
                    if (Geometry.SegmentBlockedByCircle(position, star.Position, b.Position, b.Radius)) lit = false;
                }
                if (!lit) continue;
                double flux = (referenceDistance * referenceDistance) / (d * d);
                total += flux;
                if (flux > bestFlux) { bestFlux = flux; bestAngle = toStar.Angle; }
            }
            return new SunLight(total, bestAngle);
        }
    }
}
