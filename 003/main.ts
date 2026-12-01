type Constructor<T = any> = new (...args: any[]) => T;
type MethodT = (this: Constructor<any>, ...args: any[]) => any;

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
        ([_, constructor]) => constructor === this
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
          await target.call(this, args);
          break;
        } catch (error) {
          if (missingAttempts === 0) {
            throw error;
          }
        }
      }
    };
  };
}

@RegisterCommands("world")
class MyClass {
  @Command("greet")
  @Retry(2, 1500)
  public static greet(name: string) {
    if (Math.random() < 0.5) {
      throw new Error("GREETING_ERROR");
    } else {
      console.log(`Hello ${name}`);
    }
  }
}

MyClass.greet("João");

console.log(...CONSTRUCTORS);
console.log(...COMMANDS);
