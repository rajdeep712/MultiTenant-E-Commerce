import jwt from "jsonwebtoken";
export const signAccessToken = (payload) => {
    return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
        expiresIn: (process.env.ACCESS_TOKEN_EXPIRES ||
            "15m"),
    });
};
export const verifyAccessToken = (token) => {
    return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
};
/**
 * Token used to identify the user during email verification flow.
 * Expires in 30 days — if the user doesn't verify within this window,
 * they must re-register.
 */
export const signVerificationToken = (payload) => {
    return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
        expiresIn: "30d",
    });
};
export const verifyVerificationToken = (token) => {
    return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
};
/////====FOR MERGING GOOGLE ACCOUNT WITH LOCAL ACCOUNT
export const signGoogleMergeToken = (payload) => {
    return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
        expiresIn: "10m",
    });
};
export const verifyGoogleMergeToken = (token) => {
    return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
};
