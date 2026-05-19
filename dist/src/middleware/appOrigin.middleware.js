"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.appOriginMiddleware = void 0;
/**
 * Blocks requests that don't carry the correct X-App-Origin header.
 * Intended for write endpoints that should only be called from the official app,
 * not from Postman or other external clients.
 *
 * If APP_SECRET_HEADER is not configured, the middleware is a no-op
 * (allows all requests) so local dev works without extra setup.
 */
const appOriginMiddleware = (req, res, next) => {
    const secret = process.env.APP_SECRET_HEADER;
    if (!secret) {
        next();
        return;
    }
    const incoming = req.headers["x-app-origin"];
    if (incoming !== secret) {
        res.status(403).json({ success: false, message: "Acceso no autorizado" });
        return;
    }
    next();
};
exports.appOriginMiddleware = appOriginMiddleware;
//# sourceMappingURL=appOrigin.middleware.js.map