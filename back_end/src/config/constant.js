export const DB_NAME = 'smart_garden';

// 🌱 Sensor Calibration Values for ESP32 (12-bit ADC: 0-4095)
// Soil Moisture Sensor Configuration
export const SOIL_MOISTURE_CALIBRATION = {
  // ADC value when soil is completely dry (0%)
  DRY_ADC_VALUE: 3000,
  // ADC value when soil is completely wet (100%)
  WET_ADC_VALUE: 1200
};

/**
 * Convert soil moisture ADC value to percentage
 * @param {number} adcValue - Raw ADC value from ESP32 (0-4095)
 * @returns {number} - Soil moisture percentage (0-100)
 */
export const convertSoilMoistureADCToPercent = (adcValue) => {
  const { DRY_ADC_VALUE, WET_ADC_VALUE } = SOIL_MOISTURE_CALIBRATION;
  
  // Clamp the value between wet and dry
  const clampedValue = Math.max(WET_ADC_VALUE, Math.min(DRY_ADC_VALUE, adcValue));
  
  // Formula: ((dry - raw) / (dry - wet)) * 100
  const percentage = ((DRY_ADC_VALUE - clampedValue) / (DRY_ADC_VALUE - WET_ADC_VALUE)) * 100;
  
  // Return rounded percentage between 0-100
  return Math.round(Math.max(0, Math.min(100, percentage)));
};

// 💡 Light Sensor Calibration (BH1750 - 0-65535 lux)
// Optimal light for plants: 2000-3000 lux
export const LIGHT_CALIBRATION = {
  // Minimum lux value (0% light)
  MIN_LUX: 0,
  // Maximum lux value that represents 100% (practical max for plants)
  // BH1750 can read up to 65535 lux, but we scale to 10000 lux for better plant-relevant percentages
  MAX_LUX: 10000
};

/**
 * Convert light lux value to percentage
 * @param {number} luxValue - Raw lux value from BH1750 sensor
 * @returns {number} - Light intensity percentage (0-100)
 * 
 * Light levels reference:
 * - 0-100 lux: Very dim (night/heavily shaded)
 * - 100-500 lux: Dim (shaded indoor)
 * - 500-2000 lux: Moderate (indoor with window)
 * - 2000-10000 lux: Bright (outdoor indirect sun)
 * - >10000 lux: Very bright (direct sunlight)
 */
export const convertLightLuxToPercent = (luxValue) => {
  const { MIN_LUX, MAX_LUX } = LIGHT_CALIBRATION;
  
  // Clamp the value between min and max
  const clampedValue = Math.max(MIN_LUX, Math.min(MAX_LUX, luxValue));
  
  // Formula: ((lux - min) / (max - min)) * 100
  const percentage = ((clampedValue - MIN_LUX) / (MAX_LUX - MIN_LUX)) * 100;
  
  // Return rounded percentage between 0-100
  return Math.round(Math.max(0, Math.min(100, percentage)));
};