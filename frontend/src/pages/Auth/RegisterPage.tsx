// frontend/src/pages/Auth/RegisterPage.tsx

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { Mail, User, UserPlus } from "lucide-react";
import { AuthLayout } from "./AuthLayout";
import { IconInput, PasswordInput } from "./AuthInputs";
import formStyles from "./AuthForm.module.css";
import { passwordStrength, registerSchema } from "./authSchemas";
import type { RegisterFormValues } from "./authSchemas";
import { useAuth } from "../../context/AuthContext";
import { Button, Field, InlineAlert, cx } from "../../components/ui";
import { pushToast } from "../../components/Toast/toastStore";
import { ApiError, getErrorMessage } from "../../lib/http";

const FIELDS = ["name", "email", "password"] as const;

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
    mode: "onTouched",
  });

  useEffect(() => {
    setFocus("name");
  }, [setFocus]);

  const password = watch("password");
  const strength = passwordStrength(password);

  async function onValid(values: RegisterFormValues) {
    setFormError(null);
    try {
      const user = await registerUser(values);
      pushToast(`Conta criada. Boas-vindas, ${user.name.split(" ")[0]}!`, "success");
      // O PublicOnlyRoute leva ao app; na primeira visita, às boas-vindas.
    } catch (error) {
      if (error instanceof ApiError) {
        for (const field of FIELDS) {
          if (error.fieldErrors[field]) setError(field, { message: error.fieldErrors[field] });
        }
        if (error.status === 409) setFocus("email");
      }
      setFormError(getErrorMessage(error, "Não foi possível criar a conta. Tente novamente."));
    }
  }

  return (
    <AuthLayout
      title="Crie sua conta"
      subtitle="Leva menos de um minuto. Depois é só cadastrar suas ações."
      footer={
        <span>
          Já tem conta?{" "}
          <Link className={formStyles.link} to="/login">
            Entrar
          </Link>
        </span>
      }
    >
      <form className={formStyles.form} onSubmit={handleSubmit(onValid)} noValidate>
        {formError && <InlineAlert>{formError}</InlineAlert>}

        <Field label="Nome" error={errors.name?.message}>
          <IconInput icon={<User size={17} />} autoComplete="name" placeholder="Seu nome" {...register("name")} />
        </Field>

        <Field label="E-mail" error={errors.email?.message}>
          <IconInput icon={<Mail size={17} />} type="email" autoComplete="email" inputMode="email" placeholder="voce@email.com" {...register("email")} />
        </Field>

        <Field label="Senha" error={errors.password?.message} hint="Mínimo de 8 caracteres, com letras e números.">
          <PasswordInput autoComplete="new-password" placeholder="Crie uma senha" {...register("password")} />
        </Field>

        {password && (
          <div className={cx(formStyles.strength, formStyles[`strength${strength.score}`])} aria-live="polite">
            <div className={formStyles.strengthBars} aria-hidden="true">
              <span className={formStyles.strengthBar} />
              <span className={formStyles.strengthBar} />
              <span className={formStyles.strengthBar} />
              <span className={formStyles.strengthBar} />
            </div>
            <span>Força: {strength.label}</span>
          </div>
        )}

        <Field label="Confirmar senha" error={errors.confirmPassword?.message}>
          <PasswordInput autoComplete="new-password" placeholder="Repita a senha" {...register("confirmPassword")} />
        </Field>

        <Button type="submit" variant="primary" size="lg" fullWidth icon={<UserPlus size={18} />} isLoading={isSubmitting} loadingText="Criando conta..." className={formStyles.submit}>
          Criar conta
        </Button>
      </form>
    </AuthLayout>
  );
}
