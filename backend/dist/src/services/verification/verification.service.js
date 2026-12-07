import prisma from "../../db/prisma.js";
import { approveApplication, markForReupload, markManualReview, rejectApplication, } from "./applicationStatus.service.js";
import { extractSubmissionDocuments } from "./extractSubmissionDocuments.service.js";
import { RiskEngine } from "./riskEngine.service.js";
import { verifyBrand } from "./verifyBrand.service.js";
import { verifyCompany } from "./verifyCompany.service.js";
import { verifyIndividual } from "./verifyIndividual.service.js";
import { verifySmallBusiness } from "./verifySmallBusiness.service.js";
export async function verifySubmission(submissionId) {
    const submission = await prisma.sellerVerificationSubmission.findUnique({
        where: {
            id: submissionId,
        },
        include: {
            documents: true,
            application: true
        },
    });
    if (!submission) {
        throw new Error("Document submission not found");
    }
    const { extracted, issues } = await extractSubmissionDocuments(submission.documents, submission.application.businessType);
    /**
     * Required doc blurry or wrong document submit
     */
    if (Object.keys(issues).length > 0 && issues["reupload"]) {
        await markForReupload(submission.id, submission.application.id, issues);
        return;
    }
    const riskEngine = new RiskEngine();
    switch (submission.application.businessType) {
        case "INDIVIDUAL":
            verifyIndividual(submission.application, extracted, riskEngine);
            break;
        case "SMALL_BUSINESS":
            await verifySmallBusiness(submission.application, extracted, riskEngine);
            break;
        case "BRAND":
            await verifyBrand(submission.application, extracted, riskEngine);
            break;
        case "COMPANY":
            await verifyCompany(submission.application, extracted, riskEngine);
            break;
    }
    const score = riskEngine.getRiskScore();
    const reasons = riskEngine.getReasons();
    /**
     * Early Reject
     */
    if (score > 75) {
        await rejectApplication(submission.id, submission.application.id, score, reasons, extracted);
        return;
    }
    /**
     * Manual Review
     */
    if (score >= 41 && score <= 75) {
        await markManualReview(submission.id, submission.application.id, score, reasons, extracted);
        return;
    }
    await approveApplication(submission.id, submission.application.id, score, extracted);
}
