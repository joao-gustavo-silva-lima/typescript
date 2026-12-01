type Constructor<T = any> = new (...args: any[]) => T;
type MethodT = (this: unknown, ...args: any[]) => any;

const CONSTRUCTORS = new Map<string, Constructor>();
const COMMANDS = new Map<string, Function>();

function RegisterCommands(prefix: string) {
  if (CONSTRUCTORS.get(prefix)) {
    throw new Error(
      `A constructor for the prefix "${prefix}" is already registered.`
    );
  }

  return function (
    target: Constructor,
    context: ClassDecoratorContext<Constructor>
  ) {
    CONSTRUCTORS.set(prefix, target);
  };
}

function Command(name: string) {
  return function (target: MethodT, context: ClassMethodDecoratorContext) {
    context.addInitializer(function () {
      const constructor = context.static ? this : (this as any).constructor;

      const query = [...CONSTRUCTORS].find(
        ([prefix, methodConstructor]) => methodConstructor === methodConstructor
      );

      if (query === undefined) {
        throw new Error(
          `The class "${constructor.name}" containing the method "${context.name.toString()}" misses the RegisterCommands decorator.`
        );
      }

      const [prefix] = query;

      COMMANDS.set(`${prefix}:${name}`, target);
    });

    return target;
  };
}

function Retry(attempts: number, delayMs: number = 0) {
  const delay = Math.abs(delayMs);

  return function (target: MethodT, context: ClassMethodDecoratorContext) {
    return async function (this: Constructor, ...args: any[]) {
      let missingAttempts = attempts;

      while (missingAttempts > 0) {
        if (missingAttempts < attempts && delay > 0) {
          await new Promise((resolve) => setTimeout(resolve, delay));
        }

        try {
          missingAttempts--;
          const returnValue = await target.apply(this, args);
          return returnValue;
        } catch (error) {
          if (missingAttempts === 0) {
            throw error;
          }
        }
      }
    };
  };
}

function Time(label?: string) {
  return function (target: MethodT, context: ClassMethodDecoratorContext) {
    return async function (this: Constructor, ...args: any[]) {
      try {
        const initialTime = performance.now();
        const returnValue = await target.apply(this, args);
        const duration = performance.now() - initialTime;

        console.log(`${label ?? target.name} | ${duration.toFixed(2)}ms`);

        return returnValue;
      } catch (error) {
        throw error;
      }
    };
  };
}

@RegisterCommands("world")
class MyClass {
  @Command("greet")
  @Retry(2, 1500)
  @Time()
  public static greet(name: string) {
    if (Math.random() < 0.5) {
      throw new Error("GREETING_ERROR");
    } else {
      console.log(`Hello ${name}`);
    }
  }
}

MyClass.greet("João");
