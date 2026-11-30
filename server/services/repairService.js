import RepairRequest from "../models/RepairRequest.js";
import AppError from "../utils/AppError.js";

import { sanitizeRequest } from "./requestService.js";
import { notifySafely } from "./notificationService.js";

import {
  STAGES,
  CUSTOMER_OUTCOMES,
} from "../validators/repairValidator.js";

async function findAssignedRepair(freelancerId, requestId) {
  const repair = await RepairRequest.findOne({
    _id: requestId,
    assignedFreelancerId: freelancerId,
  });

  if (!repair) {
    throw new AppError(
      "Repair not found.",
      404,
      "REPAIR_NOT_FOUND"
    );
  }

  return repair;
}

function requireInProgress(repair) {
  if (repair.status !== "In Progress" || repair.outcome) {
    throw new AppError(
      "Only in-progress repairs can be updated.",
      409,
      "INVALID_REPAIR_STATUS"
    );
  }
}

function requireSuccessfulUpdate(repair) {
  if (!repair) {
    throw new AppError(
      "The repair has changed. Refresh and try again.",
      409,
      "REPAIR_STATE_CHANGED"
    );
  }

  return sanitizeRequest(repair);
}

// Advance to the next repair stage.
export async function advanceRepairStage(
  freelancerId,
  requestId,
  input
) {
  const repair = await findAssignedRepair(
    freelancerId,
    requestId
  );

  requireInProgress(repair);

  const currentIndex = STAGES.indexOf(repair.stage);
  const expectedStage = STAGES[currentIndex + 1];

  if (!expectedStage || input.stage !== expectedStage) {
    throw new AppError(
      expectedStage
        ? `The next repair stage must be "${expectedStage}".`
        : "This repair is already at the final stage.",
      409,
      "INVALID_STAGE_TRANSITION"
    );
  }

  const updated = await RepairRequest.findOneAndUpdate(
    {
      _id: requestId,
      assignedFreelancerId: freelancerId,
      status: "In Progress",
      stage: repair.stage,
      outcome: null,
    },
    {
      $set: {
        stage: input.stage,
      },

      $push: {
        history: {
          label: input.stage,
          at: new Date(),
          note: input.note || undefined,
        },
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  const result = requireSuccessfulUpdate(updated);

  // Notify the customer about repair progress.
  await notifySafely({
    userId: updated.customerId,
    type: "PROGRESS_UPDATED",
    message: `Your repair "${updated.title}" is now at stage: ${updated.stage}.`,
    requestId: updated._id,
  });

  return result;
}

// Record successful repair completion.
export async function completeRepair(
  freelancerId,
  requestId
) {
  const repair = await findAssignedRepair(
    freelancerId,
    requestId
  );

  requireInProgress(repair);

  if (repair.stage !== "Ready for Pickup") {
    throw new AppError(
      'Move the repair to "Ready for Pickup" before completing it.',
      409,
      "REPAIR_NOT_READY"
    );
  }

  const now = new Date();

  const updated = await RepairRequest.findOneAndUpdate(
    {
      _id: requestId,
      assignedFreelancerId: freelancerId,
      status: "In Progress",
      stage: "Ready for Pickup",
      outcome: null,
    },
    {
      $set: {
        status: "Closed",
        outcome: "Completed",
        closedAt: now,
      },

      $push: {
        history: {
          label: "Repair completed",
          at: now,
        },
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  const result = requireSuccessfulUpdate(updated);

  // Notify the customer about repair completion.
  await notifySafely({
    userId: updated.customerId,
    type: "REPAIR_COMPLETED",
    message: `Your repair "${updated.title}" has been completed successfully.`,
    requestId: updated._id,
  });

  return result;
}

// Mark a device as unrepairable.
export async function markUnrepairable(
  freelancerId,
  requestId
) {
  const repair = await findAssignedRepair(
    freelancerId,
    requestId
  );

  requireInProgress(repair);

  const updated = await RepairRequest.findOneAndUpdate(
    {
      _id: requestId,
      assignedFreelancerId: freelancerId,
      status: "In Progress",
      outcome: null,
    },
    {
      $set: {
        status: "Awaiting Customer Decision",
      },

      $push: {
        history: {
          label:
            "Marked unrepairable — awaiting customer decision",
          at: new Date(),
        },
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  const result = requireSuccessfulUpdate(updated);

  // Notify the customer that a decision is required.
  await notifySafely({
    userId: updated.customerId,
    type: "REPAIR_UNREPAIRABLE",
    message: `Your device "${updated.title}" could not be repaired. Please choose a final outcome.`,
    requestId: updated._id,
  });

  return result;
}

// Record the customer's final device decision.
export async function chooseCustomerOutcome(
  customerId,
  requestId,
  outcome
) {
  const repair = await RepairRequest.findOne({
    _id: requestId,
    customerId,
  });

  if (!repair) {
    throw new AppError(
      "Repair request not found.",
      404,
      "REQUEST_NOT_FOUND"
    );
  }

  if (
    repair.status !== "Awaiting Customer Decision" ||
    repair.outcome
  ) {
    throw new AppError(
      "This request is not waiting for a customer decision.",
      409,
      "INVALID_REPAIR_STATUS"
    );
  }

  if (!CUSTOMER_OUTCOMES.includes(outcome)) {
    throw new AppError(
      "Choose one of the available outcomes.",
      400,
      "INVALID_OUTCOME"
    );
  }

  const now = new Date();

  const updated = await RepairRequest.findOneAndUpdate(
    {
      _id: requestId,
      customerId,
      status: "Awaiting Customer Decision",
      outcome: null,
    },
    {
      $set: {
        status: "Closed",
        outcome,
        closedAt: now,
      },

      $push: {
        history: {
          label: `Customer decision — ${outcome}`,
          at: now,
        },
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  const result = requireSuccessfulUpdate(updated);

  // Notify the assigned freelancer about the decision.
  if (updated.assignedFreelancerId) {
    await notifySafely({
      userId: updated.assignedFreelancerId,
      type: "OUTCOME_RECORDED",
      message: `The customer selected "${updated.outcome}" for "${updated.title}".`,
      requestId: updated._id,
    });
  }

  return result;
}
