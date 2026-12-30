import { evaluate, solve, compile } from "./math";
import { convert } from "./Tools";

test.each([
  ["-2^2", -4],
  ["2^3^2", 512],
  ["2^-2", 0.25],
  ["2(5+1)", 12],
  ["1.2e-7*10", 1.2e-6],
  ["2π", Math.PI * 2],
  ["√9", 3],
])("%s evaluates correctly", (expr, n) =>
  expect(evaluate(expr)).toBeCloseTo(n, 12),
);
test.each(["2.1.2", "1?4", "2 3", "sqrt(-1)", "1/0", "2^", "2x"])(
  "rejects %s",
  (s) => expect(() => evaluate(s)).toThrow(),
);
test("solves equations on both sides", () => {
  expect(solve("2(x+3) = x + 10").value).toBe(4);
  expect(solve("2x+5=17").value).toBe(6);
  expect(solve("x² - 5x + 6 = 0").roots).toEqual([2, 3]);
  expect(solve("(x-3)^2=0").roots).toEqual([3]);
  expect(solve("x^2+4=0").answer).toBe("No real roots");
  expect(solve("x=x").answer).toBe("All real numbers");
  expect(solve("x=x+1").answer).toBe("No solution");
  expect(() => solve("1/x=3")).toThrow();
  expect(() => solve("x^3=8")).toThrow();
});
test("graphs evaluate a variable with angle mode", () => {
  expect(compile("sin(x)", "RAD")(Math.PI / 2)).toBeCloseTo(1);
  expect(compile("x^2-4")(2)).toBe(0);
});
test("unit conversions account for temperature offsets", () => {
  expect(convert(100, "Temperature", "°C", "°F")).toBe(212);
  expect(convert(32, "Temperature", "°F", "K")).toBe(273.15);
  expect(convert(1, "Length", "miles", "m")).toBe(1609.344);
});
