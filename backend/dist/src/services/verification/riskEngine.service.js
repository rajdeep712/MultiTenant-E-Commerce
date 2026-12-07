export class RiskEngine {
    score = 0;
    reasons = [];
    add(points, reason) {
        this.score += points;
        this.reasons.push(reason);
    }
    getRiskScore() {
        return this.score;
    }
    getReasons() {
        return this.reasons;
    }
    shouldReject() {
        return this.score > 75;
    }
    shouldManualReview() {
        return this.score >= 41 && this.score <= 75;
    }
    shouldApprove() {
        return this.score <= 40;
    }
}
