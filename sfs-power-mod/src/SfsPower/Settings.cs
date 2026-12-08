namespace SfsPower
{
    public enum PowerDifficulty { Off, Easy, Normal, Realistic }

    /// <summary>Per-world switches. Everything is opt-in so the stock game is untouched when Off.</summary>
    public sealed class PowerSettings
    {
        public bool PowerEnabled = true;
        public bool SignalEnabled = true;
        /// <summary>Probes without signal cannot be controlled (crewed vessels always can).</summary>
        public bool SignalRequiredForProbes = true;
        public double SolarMultiplier = 1.0;
        public double ConsumptionMultiplier = 1.0;
        /// <summary>Distance at which a panel receives flux 1.0 (e.g. the home planet's orbit radius).</summary>
        public double SolarReferenceDistance = 1.0e9;
        /// <summary>Signal propagation speed, in game distance units per second.</summary>
        public double SignalSpeed = 3.0e8;

        public static PowerSettings ForDifficulty(PowerDifficulty d)
        {
            switch (d)
            {
                case PowerDifficulty.Off: return new PowerSettings { PowerEnabled = false, SignalEnabled = false, SignalRequiredForProbes = false };
                case PowerDifficulty.Easy: return new PowerSettings { SignalRequiredForProbes = false, SolarMultiplier = 1.5, ConsumptionMultiplier = 0.5 };
                case PowerDifficulty.Realistic: return new PowerSettings { SolarMultiplier = 1.0, ConsumptionMultiplier = 1.5 };
                default: return new PowerSettings();
            }
        }
    }
}
