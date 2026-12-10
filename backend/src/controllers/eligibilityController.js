import Country from '../models/Country.js';
import { assessVisaEligibility } from '../services/eligibilityService.js';

export async function runEligibilityAssessment(req, res, next) {
  try {
    const { destinationSlug = '' } = req.body;
    let destinationName = req.body.destinationName || destinationSlug;

    if (destinationSlug) {
      const country = await Country.findOne({ slug: destinationSlug.toLowerCase() }).lean();
      if (country) {
        destinationName = country.name;
      }
    }

    const assessment = assessVisaEligibility({
      ...req.body,
      destinationName,
    });

    return res.json({ assessment });
  } catch (err) {
    next(err);
  }
}
