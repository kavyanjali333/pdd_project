import Country from '../models/Country.js';
import VisaType from '../models/VisaType.js';
import Requirement from '../models/Requirement.js';

export async function listCountries(req, res, next) {
  try {
    const { search = '', region = '', category = '', popular = '', sort = 'popular' } = req.query;

    const filter = { isActive: true };
    if (region && region !== 'All') {
      filter.region = region;
    }
    if (popular === 'true') {
      filter.popular = true;
    }
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { region: regex }, { capital: regex }];
    }

    let sortObj = { popular: -1, name: 1 };
    if (sort === 'fee_asc') sortObj = { startingFeeUsd: 1, name: 1 };
    else if (sort === 'fee_desc') sortObj = { startingFeeUsd: -1, name: 1 };
    else if (sort === 'name') sortObj = { name: 1 };

    const countries = await Country.find(filter).sort(sortObj).lean();
    const countryIds = countries.map((c) => c._id);

    const visaFilter = { country: { $in: countryIds }, isActive: true };
    if (category && category !== 'All') {
      visaFilter.category = category;
    }
    const visaTypes = await VisaType.find(visaFilter).lean();

    const visaMap = new Map();
    for (const vt of visaTypes) {
      const key = String(vt.country);
      if (!visaMap.has(key)) visaMap.set(key, []);
      visaMap.get(key).push(vt);
    }

    const enriched = countries
      .map((c) => ({
        ...c,
        visaTypes: visaMap.get(String(c._id)) || [],
      }))
      .filter((c) => (!category || category === 'All' ? true : c.visaTypes.length > 0));

    return res.json({
      count: enriched.length,
      countries: enriched,
      disclaimer:
        'Visa fees, processing estimates, and requirements shown are informational estimates. Always verify against official government immigration portals.',
    });
  } catch (err) {
    next(err);
  }
}

export async function getCountryBySlug(req, res, next) {
  try {
    const { slug } = req.params;
    const country = await Country.findOne({ slug: slug.toLowerCase(), isActive: true }).lean();
    if (!country) {
      return res.status(404).json({ message: 'Destination country not found.' });
    }

    const visaTypes = await VisaType.find({ country: country._id, isActive: true }).lean();
    const requirements = await Requirement.find({ country: country._id }).lean();

    const reqByVisa = new Map();
    for (const r of requirements) {
      const key = String(r.visaType);
      if (!reqByVisa.has(key)) reqByVisa.set(key, []);
      reqByVisa.get(key).push(r);
    }

    const visasWithReqs = visaTypes.map((v) => ({
      ...v,
      requirements: reqByVisa.get(String(v._id)) || [],
    }));

    return res.json({
      country,
      visaTypes: visasWithReqs,
    });
  } catch (err) {
    next(err);
  }
}

export async function compareCountries(req, res, next) {
  try {
    const slugsParam = String(req.query.slugs || '');
    const slugs = slugsParam
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 4);

    if (slugs.length === 0) {
      return res.status(400).json({ message: 'Provide at least one country slug to compare.' });
    }

    const category = req.query.category || '';
    const countries = await Country.find({ slug: { $in: slugs }, isActive: true }).lean();
    const countryIds = countries.map((c) => c._id);

    const visaFilter = { country: { $in: countryIds }, isActive: true };
    if (category && category !== 'All') visaFilter.category = category;

    const [visaTypes, requirements] = await Promise.all([
      VisaType.find(visaFilter).lean(),
      Requirement.find({ country: { $in: countryIds } }).lean(),
    ]);

    const result = countries.map((c) => {
      const cVisas = visaTypes.filter((v) => String(v.country) === String(c._id));
      const cReqs = requirements.filter((r) => String(r.country) === String(c._id));
      return {
        ...c,
        visaTypes: cVisas.map((v) => ({
          ...v,
          requirements: cReqs.filter((r) => String(r.visaType) === String(v._id)),
        })),
      };
    });

    return res.json({
      compared: result,
      disclaimer:
        'Comparison metrics are estimates for planning only. Confirm official fees and processing timelines with each country’s government portal.',
    });
  } catch (err) {
    next(err);
  }
}
