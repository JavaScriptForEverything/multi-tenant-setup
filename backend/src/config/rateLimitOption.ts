export const rateLimitOption = {
  windowMs: 30 * 1000, 		// 30 seconds
  max: 5000,             		// Limit each IP to 50 requests per window
  standardHeaders: true, 	// Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false,  	// Disable the `X-RateLimit-*` headers
  message: {
    status: 429,
    success: false,
    message: "Too many requests, please try again after 30 seconds.",
  },
};