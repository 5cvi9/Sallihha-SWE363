import {
    createOffer,
    getFreelancerOffers,
    withdrawOffer,
    getCustomerRequestOffers,
    acceptOffer,
    rejectOffer,
} from "../services/offerService.js";

export async function submitOffer(req, res, next) {
    try {
        const offer = await createOffer(
            req.user,
            req.params.id,
            req.validatedBody
        );

        return res.status(201).json({
            success: true,
            message: "Offer submitted successfully.",
            data: { offer },
        });
    } catch (error) {
        next(error);
    }
}

export async function listFreelancerOffers(req, res, next) {
    try {
        const offers = await getFreelancerOffers(req.user._id);

        return res.status(200).json({
            success: true,
            data: { offers },
        });
    } catch (error) {
        next(error);
    }
}

export async function withdraw(req, res, next) {
    try {
        const offer = await withdrawOffer(
            req.user._id,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: "Offer withdrawn successfully.",
            data: { offer },
        });
    } catch (error) {
        next(error);
    }
}

export async function listRequestOffers(req, res, next) {
    try {
        const offers = await getCustomerRequestOffers(
            req.user._id,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            data: { offers },
        });
    } catch (error) {
        next(error);
    }
}

export async function accept(req, res, next) {
    try {
        const result = await acceptOffer(
            req.user._id,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: "Offer accepted successfully.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
}

export async function reject(req, res, next) {
    try {
        const offer = await rejectOffer(
            req.user._id,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: "Offer rejected successfully.",
            data: { offer },
        });
    } catch (error) {
        next(error);
    }
}
