const { z } = require("zod");

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(100),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(100),
});

const problemSchema = z.object({
  title: z.string().min(3).max(200),
  statement: z.string().min(10),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  tags: z.array(z.string().min(1)).default([]),
  samples: z.array(z.object({ input: z.string(), output: z.string() })).min(1),
  hiddenTests: z.array(z.object({ input: z.string(), output: z.string() })).min(1),
});

const runSchema = z.object({
  language: z.enum(["js", "py", "cpp"]),
  code: z.string().min(1).max(50000),
  stdin: z.string().max(10000).optional().default(""),
});

const submitSchema = z.object({
  language: z.enum(["js", "py", "cpp"]),
  code: z.string().min(1).max(50000),
});

module.exports = {
  registerSchema,
  loginSchema,
  problemSchema,
  runSchema,
  submitSchema,
};
