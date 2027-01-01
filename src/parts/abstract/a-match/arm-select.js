if (!this.subcontrollers.includes(ARM_IN))
 throw __error(`the given value is not a subcontroller of the match`)

if (this.arm === ARM_IN && (ARM_RID === null || ARM_RID === this.arm.rid))
 return false

return this.ensureRID(this.offsets.get(ARM_IN) + (ARM_RID ?? 0n), SKIP_RUNTIME_STATE_DISTRIBUTION)