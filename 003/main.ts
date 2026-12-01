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

@RegisterCommands("world")
class MyClass {
  @Command("greet")
  public static greet(name: string) {
    console.log(`Hello ${name}`);
  }
}

MyClass.greet("João");

console.log(...CONSTRUCTORS);
console.log(...COMMANDS);
