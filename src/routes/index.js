import { Router } from 'express';
import authRoutes from './auth.routes.js';
import waitlistRoutes from './waitlist.routes.js';
import ambassadorRoutes from './ambassador.routes.js';
import adminRoutes from './admin.routes.js';
import promptRoutes from './prompt.routes.js';
import forumRoutes from './forum.routes.js';
import rewardRoutes from './reward.routes.js';
import leaderboardRoutes from './leaderboard.routes.js';
import referralRoutes from './referral.routes.js';
import productRoutes from './product.routes.js';
import orderRoutes from './order.routes.js';
import marketRoutes from './market.routes.js';
import schoolRoutes from './school.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/waitlist', waitlistRoutes);
router.use('/ambassador', ambassadorRoutes);
router.use('/admin', adminRoutes);
router.use('/prompts', promptRoutes);
router.use('/forum', forumRoutes);
router.use('/rewards', rewardRoutes);
router.use('/leaderboards', leaderboardRoutes);
router.use('/referrals', referralRoutes);
router.use('/products', productRoutes);
router.use('/orders', orderRoutes);
router.use('/markets', marketRoutes);
router.use('/schools', schoolRoutes);

export default router;
