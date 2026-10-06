/**
 * Store API routes (/api/*)
 * Phase 1: config, products, categories, tags, auth
 */
import { Hono } from "hono";
import { getConfig } from "../handlers/config";
import { getSiteImageFile } from "../handlers/site-images";
import { getHome } from "../handlers/home";
import { getProducts, getProductBySlug, getProductImageFile } from "../handlers/products";
import { getCategories } from "../handlers/categories";
import { getCategoryDetail } from "../handlers/category-detail";
import { getTags } from "../handlers/tags";
import { getRecommendations } from "../handlers/recommendations";
import { getSearch, getSearchSuggest } from "../handlers/search";
import { getProfile, patchProfileUpdate } from "../handlers/profile";
import { getProfileNotifications, patchNotificationRead } from "../handlers/notifications";
import { getOrders } from "../handlers/orders";
import { getReturnsList, postReturnCreate, getReturnDetail } from "../handlers/returns";
import { getWishlist, postWishlistAdd, postWishlistRemove } from "../handlers/wishlist";
import { getBlogList, getBlogDetail } from "../handlers/blog";
import { postNewsletterSubscribe } from "../handlers/newsletter";
import { getSubscriptionsList, postSubscriptionCreate } from "../handlers/subscriptions";
import { postPasswordReset } from "../handlers/password-reset";
import { getBuilderResults } from "../handlers/builder";
import { getLimitedDrops } from "../handlers/limited-drops";
import { getStorefrontCopy } from "../handlers/storefront-copy";
import { getEasterSplash } from "../handlers/easter-splash";
import { getStoriesBlocks, getStoriesBlockFile } from "../handlers/stories-blocks";
import { getProductReviews, postReviewCreate } from "../handlers/reviews";
import { debugDb, debugAuth, debugAuthCheck } from "../handlers/debug";
import { postLogin, postSignup, postLogout, getMe, postStaffTicket } from "../handlers/auth";
import type { Env } from "../env";

export const apiRoutes = new Hono<{ Bindings: Env }>();

// Debug (remove in production)
apiRoutes.get("/debug/db", debugDb);
apiRoutes.get("/debug/auth", debugAuth);
apiRoutes.get("/debug/auth-check", debugAuthCheck);

// Config
apiRoutes.get("/config", getConfig);

// Site images (public file serving)
apiRoutes.get("/site-images/:slot/file", getSiteImageFile);

// Home
apiRoutes.get("/home", getHome);

// Builder
apiRoutes.get("/builder/results", getBuilderResults);

// Limited drops
apiRoutes.get("/limited-drops", getLimitedDrops);

// Storefront copy
apiRoutes.get("/storefront-copy", getStorefrontCopy);

// Easter splash (public)
apiRoutes.get("/easter-splash", getEasterSplash);

// Stories page blocks (public)
apiRoutes.get("/stories-blocks", getStoriesBlocks);
apiRoutes.get("/stories-blocks/:id/file", getStoriesBlockFile);

// Recommendations
apiRoutes.get("/recommendations", getRecommendations);

// Search
apiRoutes.get("/search/suggest", getSearchSuggest);
apiRoutes.get("/search", getSearch);

// Products (more specific routes first)
apiRoutes.get("/products", getProducts);
apiRoutes.get("/products/:productId/images/:imageId/file", getProductImageFile);
apiRoutes.get("/products/:slug/reviews", getProductReviews);
apiRoutes.get("/products/:slug", getProductBySlug);

// Reviews
apiRoutes.post("/reviews/create", postReviewCreate);

// Categories
apiRoutes.get("/categories", getCategories);
apiRoutes.get("/categories/:slug", getCategoryDetail);

// Tags
apiRoutes.get("/tags", getTags);

// Auth
apiRoutes.post("/auth/login", postLogin);
apiRoutes.post("/auth/signup", postSignup);
apiRoutes.post("/auth/logout", postLogout);
apiRoutes.post("/auth/password-reset", postPasswordReset);
apiRoutes.get("/auth/me", getMe);
apiRoutes.post("/auth/staff-ticket", postStaffTicket);

// Profile
apiRoutes.get("/profile", getProfile);
apiRoutes.patch("/profile/update", patchProfileUpdate);
apiRoutes.get("/profile/notifications", getProfileNotifications);

// Notifications
apiRoutes.patch("/notifications/:id/read", patchNotificationRead);

// Orders
apiRoutes.get("/orders", getOrders);

// Returns
apiRoutes.get("/returns", getReturnsList);
apiRoutes.post("/returns/create", postReturnCreate);
apiRoutes.get("/returns/:id", getReturnDetail);

// Wishlist
apiRoutes.get("/wishlist", getWishlist);
apiRoutes.post("/wishlist/add/:product_id", postWishlistAdd);
apiRoutes.post("/wishlist/remove/:product_id", postWishlistRemove);

// Newsletter
apiRoutes.post("/newsletter/subscribe", postNewsletterSubscribe);

// Blog
apiRoutes.get("/blog", getBlogList);
apiRoutes.get("/blog/:slug", getBlogDetail);

// Subscriptions
apiRoutes.get("/subscriptions", getSubscriptionsList);
apiRoutes.post("/subscriptions/create", postSubscriptionCreate);
