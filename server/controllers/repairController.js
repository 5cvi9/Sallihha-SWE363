import {
    advanceRepairStage,
    completeRepair,
    markUnrepairable,
    chooseCustomerOutcome,
  } from "../services/repairService.js";

  export async function updateStage(req, res, next) {
    try {
      const repair = await advanceRepairStage(
        req.user._id,
        req.params.id,
        req.validatedBody
      );

      return res.status(200).json({
        success: true,
        message: "Repair progress updated successfully.",
        data: { repair },
      });
    } catch (error) {
      next(error);
    }
  }

  export async function complete(req, res, next) {
    try {
      const repair = await completeRepair(
        req.user._id,
        req.params.id
      );

      return res.status(200).json({
        success: true,
        message: "Repair completed successfully.",
        data: { repair },
      });
    } catch (error) {
      next(error);
    }
  }

  export async function unrepairable(req, res, next) {
    try {
      const repair = await markUnrepairable(
        req.user._id,
        req.params.id
      );

      return res.status(200).json({
        success: true,
        message:
          "Device marked unrepairable. Awaiting customer decision.",
        data: { repair },
      });
    } catch (error) {
      next(error);
    }
  }

  export async function chooseOutcome(req, res, next) {
    try {
      const repair = await chooseCustomerOutcome(
        req.user._id,
        req.params.id,
        req.validatedBody.outcome
      );

      return res.status(200).json({
        success: true,
        message: "Device outcome recorded successfully.",
        data: { repair },
      });
    } catch (error) {
      next(error);
    }
  }
