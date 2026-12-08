const ALLOWED_SERVICES = ['standard', 'express'];

function validateParcel(req, res, next) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;

  if (!originHubId || typeof originHubId !== 'string' || originHubId.trim() === '') {
    return res.status(400).json({
      success: false,
      message: 'originHubId is required',
    });
  }

  if (!destinationCity || typeof destinationCity !== 'string' || destinationCity.trim() === '') {
    return res.status(400).json({
      success: false,
      message: 'destinationCity must be a non-empty string',
    });
  }

  const numericWeight = Number(weightKg);
  if (weightKg === undefined || weightKg === null || weightKg === '' || Number.isNaN(numericWeight)) {
    return res.status(400).json({
      success: false,
      message: 'weightKg must be a valid number',
    });
  }

  if (serviceType !== undefined && !ALLOWED_SERVICES.includes(serviceType)) {
    return res.status(400).json({
      success: false,
      message: 'serviceType must be either standard or express',
    });
  }

  return next();
}

module.exports = validateParcel;
