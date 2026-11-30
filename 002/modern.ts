import { AUDIT_LOG, Audited, EVENT_RECORDS, Plan } from "./plan";

@Audited
class BasicPlan extends Plan {
  protected _price: number = 25;
}

@Audited
class ProPlan extends Plan {
  protected _price: number = 49.8;
}

const basicPlan = new BasicPlan();
const proPlan = new ProPlan();

basicPlan.price = 27.5;
proPlan.price = 56;
proPlan.applyDiscount(35);

console.log("Classes Auditadas:", AUDIT_LOG);
console.log("\nEventos Registrados: \n", ...EVENT_RECORDS);
