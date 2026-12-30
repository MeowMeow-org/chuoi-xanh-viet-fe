import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .min(1, "Vui lòng nhập email")
  .pipe(z.email("Email không đúng định dạng, ví dụ: ten@gmail.com"));

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().nonempty("Vui lòng nhập mật khẩu"),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const registerRoleSchema = z.enum(["consumer", "farmer"]);

export const registerSchema = z
  .object({
    full_name: z.string().min(1, "Vui lòng nhập họ và tên"),
    email: emailSchema,
    phone: z.string().min(1, "Vui lòng nhập số điện thoại"),
    role: registerRoleSchema,
    password: z.string().nonempty("Vui lòng nhập mật khẩu"),
    confirm_password: z
      .string()
      .min(1, "Vui lòng nhập lại mật khẩu"),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirm_password"],
  });

export type RegisterFormData = z.infer<typeof registerSchema>;
