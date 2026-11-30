export const AUDIT_LOG: string[] = [];
export const EVENT_RECORDS: Map<string, string[]> = new Map();

export function Audited<ThisT extends typeof Plan>(
  target: ThisT,
  context: ClassDecoratorContext
) {
  AUDIT_LOG.push(context.name!);
  EVENT_RECORDS.set(context.name!, []);
}

function Tracked(
  target: (...args: any[]) => void,
  context: ClassMethodDecoratorContext<Plan, typeof target.arguments>
) {
  return function (this: Plan, args: typeof target.arguments) {
    if (!AUDIT_LOG.includes(this.constructor.name)) {
      return;
    }

    const records = EVENT_RECORDS.get(this.constructor.name)!;

    if (records === undefined) {
      throw new Error(
        `${this.constructor.name} class' events are not being audited.`
      );
    }

    const initialTime = performance.now();

    target.call(this, args);

    const executionTime = performance.now() - initialTime;

    records.push(
      `${context.name.toString()} finished execution successfully in ${executionTime.toFixed(2)}ms.`
    );
  };
}

function ValidateInterval(min: number, max: number) {
  return function (
    target: (value: number) => void,
    context: ClassSetterDecoratorContext<Plan, number>
  ) {
    const setterName = context.name.toString();

    return function (this: Plan, value: number) {
      if (value < min || value > max) {
        throw new RangeError(
          `${setterName} expects a value in interval [${min}, ${max}].`
        );
      }

      const prevValue = this.price;

      target.call(this, value);

      if (!AUDIT_LOG.includes(this.constructor.name)) {
        return;
      }

      const records = EVENT_RECORDS.get(this.constructor.name)!;

      if (records === undefined) {
        throw new Error(
          `${this.constructor.name} class' events are not being audited.`
        );
      }

      records.push(`${context.name.toString()}: ${prevValue} -> ${value}`);
    };
  };
}

export abstract class Plan {
  protected abstract _price: number;

  @ValidateInterval(25, 80)
  public set price(value: number) {
    this._price = value;
  }

  public get price() {
    return this._price;
  }

  @Tracked
  public applyDiscount(percentage: number) {
    if (percentage <= 0 || percentage > 100) {
      throw new Error("Insert a valid discount value.");
    }

    this.price = this._price - (percentage / 100) * this._price;
  }
}
