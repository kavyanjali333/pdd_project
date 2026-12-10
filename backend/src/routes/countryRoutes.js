import { Router } from 'express';
import {
  listCountries,
  getCountryBySlug,
  compareCountries,
} from '../controllers/countryController.js';

const router = Router();

router.get('/', listCountries);
router.get('/compare', compareCountries);
router.get('/:slug', getCountryBySlug);

export default router;
