// frontend/src/pages/Auth/LoginPage.tsx
//
// Correções: a mensagem real do servidor (ex.: "E-mail ou senha incorretos",
// "Muitas tentativas") agora aparece — antes o código checava uma classe de
// erro que o serviço nunca lançava e sempre mostrava um texto genérico.

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { LogIn, Mail } from "lucide-react";
import { AuthLayout } from "./AuthLayout";
import { IconInput, PasswordInput } from "./AuthInputs";
import formStyles from "./AuthForm.module.css";
import { loginSchema } from "./authSchemas";
import type { LoginFormValues } from "./authSchemas";
import { useAuth } from "../../context/AuthContext";
import { Button, Field, InlineAlert } from "../../components/ui";
import { ApiError, getErrorMessage } from "../../lib/http";

export function LoginPage() {
  const { login, sessionNotice, clearSessionNotice } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  });

  useEffect(() => {
    setFocus("email");
  }, [setFocus]);

  async function onValid(values: LoginFormValues) {
    setFormError(null);
    clearSessionNotice();
    try {
      await login(values);
      // O PublicOnlyRoute redireciona para a página de origem.
    } catch (error) {
      setFormError(
        error instanceof ApiError && error.isNetworkError
          ? error.message
          : getErrorMessage(error, "Não foi possível entrar. Tente novamente."),
      );
      if (error instanceof ApiError && error.status === 401) setFocus("password");
    }
  }

  return (
    <AuthLayout
      title="Acesse sua conta"
      subtitle="Entre para acompanhar sua carteira de investimentos."
      footer={
        <span>
          Ainda não tem conta?{" "}
          <Link className={formStyles.link} to="/register">
            Cadastre-se
          </Link>
        </span>
      }
    >
      <form className={formStyles.form} onSubmit={handleSubmit(onValid)} noValidate>
        {sessionNotice && !formError && <InlineAlert tone="info">{sessionNotice}</InlineAlert>}
        {formError && <InlineAlert>{formError}</InlineAlert>}

        <Field label="E-mail" error={errors.email?.message}>
          <IconInput icon={<Mail size={17} />} type="email" autoComplete="email" inputMode="email" placeholder="voce@email.com" {...register("email")} />
        </Field>

        <Field label="Senha" error={errors.password?.message}>
          <PasswordInput autoComplete="current-password" placeholder="Sua senha" {...register("password")} />
        </Field>

        <Button type="submit" variant="primary" size="lg" fullWidth icon={<LogIn size={18} />} isLoading={isSubmitting} loadingText="Entrando..." className={formStyles.submit}>
          Entrar
        </Button>
      </form>
    </AuthLayout>
  );
}
