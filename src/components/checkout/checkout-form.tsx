"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Banknote, CreditCard, Lock, MapPin, QrCode, Store, Truck, Wallet } from "lucide-react";
import { checkoutSchema, UF, type CheckoutData, type CheckoutInput } from "@/features/checkout/schema";
import { placeOrder } from "@/features/checkout/actions";
import { getShippingQuote, previewCoupon } from "@/features/cart/actions";
import { couponStorage } from "@/features/cart/cart-store";
import { computeTotals } from "@/features/cart/totals";
import { useCartView } from "@/hooks/use-cart-view";
import type { Address } from "@/types/order";
import { Card, EmptyState } from "@/components/ui/card";
import { Button, ButtonLink } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { CartLineItem } from "@/components/cart/cart-line";
import { OrderSummary } from "@/components/cart/summary";
import { formatCep, formatPhone, formatPrice } from "@/utils/format";
import { cn } from "@/utils/cn";

type Props = {
  email: string;
  defaults: { name: string; phone: string };
  addresses: Address[];
  onlinePayments: boolean;
  storeAddress: string;
};

export function CheckoutForm({ email, defaults, addresses, onlinePayments, storeAddress }: Props) {
  const router = useRouter();
  const { items, loading, lines, clear } = useCartView();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, startSubmit] = useTransition();
  const [shipping, setShipping] = useState<{ cents: number; days: string } | null>(null);
  const [shippingMsg, setShippingMsg] = useState<string | null>(null);
  const [coupon, setCoupon] = useState<{ code: string; discountCents: number } | null>(null);
  const defaultAddress = addresses.find((a) => a.is_default) ?? addresses[0];
  const [addressChoice, setAddressChoice] = useState<string>(defaultAddress?.id ?? "new");

  const form = useForm<CheckoutInput, unknown, CheckoutData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customerName: defaults.name,
      customerPhone: defaults.phone,
      fulfillment: "pickup",
      paymentMethod: "pix_in_store",
      saveAddress: true,
      couponCode: "",
      notes: "",
      acceptTerms: false as unknown as true,
    },
  });
  const { register, handleSubmit, watch, setValue, formState } = form;
  const errors = formState.errors;
  const fulfillment = watch("fulfillment");
  const payment = watch("paymentMethod");
  const cep = watch("address.cep") ?? "";

  const linesKey = JSON.stringify(lines);
  useEffect(() => {
    const code = couponStorage.get();
    if (!code || !lines.length) return;
    previewCoupon(code, lines).then((r) => {
      setCoupon(r.ok ? r.data : null);
      setValue("couponCode", r.ok ? r.data.code : "");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linesKey]);

  const fillAddress = (a: Partial<Address>) => {
    setValue("address", {
      recipient: a.recipient ?? defaults.name,
      cep: a.cep ?? "",
      street: a.street ?? "",
      number: a.number ?? "",
      complement: a.complement ?? "",
      district: a.district ?? "",
      city: a.city ?? "",
      state: (a.state ?? "") as (typeof UF)[number],
    });
  };

  const quote = async (rawCep: string) => {
    setShipping(null);
    setShippingMsg(null);
    const digits = rawCep.replace(/\D/g, "");
    if (digits.length !== 8) return null;
    const r = await getShippingQuote(digits, lines);
    if (!r.ok) {
      setShippingMsg(r.error);
      return null;
    }
    if (r.data.quote.available) setShipping({ cents: r.data.quote.cents, days: r.data.quote.days });
    else setShippingMsg(r.data.quote.message ?? "Entrega indisponível.");
    return r.data.address;
  };

  // Ao escolher entrega, aplica o endereço salvo e calcula o frete.
  useEffect(() => {
    if (fulfillment !== "delivery") {
      setValue("address", undefined);
      setShipping(null);
      setShippingMsg(null);
      return;
    }
    const saved = addresses.find((a) => a.id === addressChoice);
    if (saved) {
      fillAddress(saved);
      void quote(saved.cep);
    } else {
      fillAddress({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fulfillment, addressChoice]);

  // Novo endereço: completa pelo CEP.
  useEffect(() => {
    if (fulfillment !== "delivery" || addressChoice !== "new") return;
    const digits = cep.replace(/\D/g, "");
    if (digits.length !== 8) return;
    quote(digits).then((info) => {
      if (!info) return;
      if (info.street) setValue("address.street", info.street);
      if (info.district) setValue("address.district", info.district);
      setValue("address.city", info.city);
      setValue("address.state", info.state as (typeof UF)[number]);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cep, addressChoice, fulfillment]);

  const totals = useMemo(
    () => computeTotals(items ?? [], coupon?.discountCents ?? 0, fulfillment === "delivery" ? shipping?.cents ?? 0 : 0),
    [items, coupon, fulfillment, shipping],
  );

  const onSubmit = (values: CheckoutData) => {
    setServerError(null);
    if (values.fulfillment === "delivery" && !shipping) {
      setServerError(shippingMsg ?? "Calcule a entrega para o seu CEP antes de continuar.");
      return;
    }
    startSubmit(async () => {
      const result = await placeOrder(
        { ...values, saveAddress: addressChoice === "new" && values.saveAddress },
        lines,
      );
      if (!result.ok) {
        setServerError(result.error);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      clear();
      couponStorage.set("");
      if (result.data.redirectUrl.startsWith("http")) window.location.href = result.data.redirectUrl;
      else router.replace(result.data.redirectUrl);
    });
  };

  if (loading) return <div className="h-96 animate-pulse rounded-3xl bg-white" aria-busy />;
  if (!items?.length) {
    return (
      <EmptyState
        title="Seu carrinho está vazio"
        description="Adicione um iPhone ao carrinho para fazer a reserva."
        action={<ButtonLink href="/produtos">Ver iPhones</ButtonLink>}
      />
    );
  }
  const blocked = items.some((i) => !i.available || i.quantity > i.stock);

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-8">
      <div className="space-y-6">
        {serverError && <Alert tone="error" title="Não foi possível concluir">{serverError}</Alert>}
        {blocked && <Alert tone="error" title="Revise o carrinho">Há itens esgotados ou com estoque menor que a quantidade.</Alert>}

        <Step n={1} title="Seus dados">
          <p className="mb-4 text-sm text-muted">Reserva vinculada à conta <b className="font-medium text-ink">{email}</b>.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome completo" htmlFor="customerName" error={errors.customerName?.message}>
              <Input id="customerName" autoComplete="name" aria-invalid={!!errors.customerName} {...register("customerName")} />
            </Field>
            <Field label="Celular / WhatsApp" htmlFor="customerPhone" error={errors.customerPhone?.message}>
              <Input
                id="customerPhone"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder="(11) 99999-9999"
                aria-invalid={!!errors.customerPhone}
                {...register("customerPhone", { onChange: (e) => (e.target.value = formatPhone(e.target.value)) })}
              />
            </Field>
          </div>
        </Step>

        <Step n={2} title="Como você quer receber">
          <div className="grid gap-3 sm:grid-cols-2">
            <ChoiceCard
              icon={<Store className="size-5" />}
              title="Retirar na loja"
              description={storeAddress || "Combine o horário pelo WhatsApp."}
              extra="Grátis"
              checked={fulfillment === "pickup"}
              {...register("fulfillment")}
              value="pickup"
            />
            <ChoiceCard
              icon={<Truck className="size-5" />}
              title="Receber em casa"
              description="Pagamento no recebimento, em regiões atendidas."
              extra={shipping ? (shipping.cents ? formatPrice(shipping.cents) : "Grátis") : "Calcular"}
              checked={fulfillment === "delivery"}
              {...register("fulfillment")}
              value="delivery"
            />
          </div>

          {fulfillment === "delivery" && (
            <div className="mt-6 space-y-4">
              {addresses.length > 0 && (
                <div className="space-y-2">
                  {addresses.map((a) => (
                    <label key={a.id} className={cn("flex cursor-pointer gap-3 rounded-2xl border p-4 text-sm transition", addressChoice === a.id ? "border-ink ring-1 ring-ink" : "border-line")}>
                      <input type="radio" name="addressChoice" className="mt-0.5 accent-brand" checked={addressChoice === a.id} onChange={() => setAddressChoice(a.id)} />
                      <span>
                        <b className="font-medium">{a.label}</b> · {a.recipient}
                        <span className="block text-muted">{a.street}, {a.number}{a.complement ? ` - ${a.complement}` : ""} · {a.district}, {a.city}/{a.state} · {formatCep(a.cep)}</span>
                      </span>
                    </label>
                  ))}
                  <label className={cn("flex cursor-pointer items-center gap-3 rounded-2xl border p-4 text-sm", addressChoice === "new" ? "border-ink ring-1 ring-ink" : "border-line")}>
                    <input type="radio" name="addressChoice" className="accent-brand" checked={addressChoice === "new"} onChange={() => setAddressChoice("new")} />
                    <MapPin className="size-4" /> Usar outro endereço
                  </label>
                </div>
              )}

              {addressChoice === "new" && (
                <div className="grid gap-4 sm:grid-cols-6">
                  <Field className="sm:col-span-2" label="CEP" htmlFor="cep" error={errors.address?.cep?.message}>
                    <Input id="cep" inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" aria-invalid={!!errors.address?.cep} {...register("address.cep", { onChange: (e) => (e.target.value = formatCep(e.target.value)) })} />
                  </Field>
                  <Field className="sm:col-span-4" label="Quem vai receber" htmlFor="recipient" error={errors.address?.recipient?.message}>
                    <Input id="recipient" autoComplete="name" {...register("address.recipient")} />
                  </Field>
                  <Field className="sm:col-span-4" label="Rua" htmlFor="street" error={errors.address?.street?.message}>
                    <Input id="street" autoComplete="address-line1" {...register("address.street")} />
                  </Field>
                  <Field className="sm:col-span-2" label="Número" htmlFor="number" error={errors.address?.number?.message}>
                    <Input id="number" inputMode="numeric" {...register("address.number")} />
                  </Field>
                  <Field className="sm:col-span-3" label="Complemento" htmlFor="complement">
                    <Input id="complement" autoComplete="address-line2" placeholder="Opcional" {...register("address.complement")} />
                  </Field>
                  <Field className="sm:col-span-3" label="Bairro" htmlFor="district" error={errors.address?.district?.message}>
                    <Input id="district" {...register("address.district")} />
                  </Field>
                  <Field className="sm:col-span-4" label="Cidade" htmlFor="city" error={errors.address?.city?.message}>
                    <Input id="city" autoComplete="address-level2" {...register("address.city")} />
                  </Field>
                  <Field className="sm:col-span-2" label="Estado" htmlFor="state" error={errors.address?.state?.message}>
                    <Select id="state" {...register("address.state")}>
                      <option value="">UF</option>
                      {UF.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
                    </Select>
                  </Field>
                  <label className="flex items-center gap-2 text-sm sm:col-span-6">
                    <input type="checkbox" className="size-4 accent-brand" {...register("saveAddress")} /> Salvar este endereço na minha conta
                  </label>
                </div>
              )}
              <p className={cn("text-sm", shipping ? "text-success" : "text-muted")} role="status">
                {shipping ? `Entrega: ${shipping.cents ? formatPrice(shipping.cents) : "grátis"} · ${shipping.days}` : shippingMsg ?? "Informe o CEP para calcular a entrega."}
              </p>
            </div>
          )}
        </Step>

        <Step n={3} title="Forma de pagamento">
          <p className="mb-4 text-sm text-muted">
            Você paga presencialmente, {fulfillment === "pickup" ? "na retirada" : "no recebimento"}. Nada é cobrado agora.
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <ChoiceCard icon={<QrCode className="size-5" />} title="Pix" description="Na loja ou na entrega" checked={payment === "pix_in_store"} {...register("paymentMethod")} value="pix_in_store" />
            <ChoiceCard icon={<CreditCard className="size-5" />} title="Cartão" description="Crédito ou débito, com parcelamento" checked={payment === "card_in_store"} {...register("paymentMethod")} value="card_in_store" />
            <ChoiceCard icon={<Banknote className="size-5" />} title="Dinheiro" description="Na loja ou na entrega" checked={payment === "cash_in_store"} {...register("paymentMethod")} value="cash_in_store" />
            {onlinePayments && (
              <ChoiceCard icon={<Wallet className="size-5" />} title="Pagar online" description="Pix ou cartão pelo Mercado Pago" checked={payment === "mercadopago"} {...register("paymentMethod")} value="mercadopago" />
            )}
          </div>
          <Field className="mt-5" label="Observações (opcional)" htmlFor="notes" error={errors.notes?.message}>
            <Textarea id="notes" maxLength={500} placeholder="Ex.: prefiro retirar no sábado de manhã." {...register("notes")} />
          </Field>
        </Step>
      </div>

      <div className="lg:sticky lg:top-32 lg:self-start">
        <Card className="space-y-5 p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Resumo da reserva</h2>
          <ul className="space-y-4">
            {items.map((i) => <CartLineItem key={i.variantId} item={i} compact />)}
          </ul>
          <OrderSummary
            totals={totals}
            couponCode={coupon?.code}
            shippingLabel={fulfillment === "pickup" ? "Retirada grátis" : shipping ? (shipping.cents ? formatPrice(shipping.cents) : "Grátis") : "A calcular"}
          />
          <label className="flex items-start gap-2.5 text-sm text-muted">
            <input type="checkbox" className="mt-0.5 size-4 accent-brand" {...register("acceptTerms")} />
            <span>
              Li e aceito os <a href="/termos" target="_blank" className="text-brand underline">termos</a> e a{" "}
              <a href="/privacidade" target="_blank" className="text-brand underline">política de privacidade</a>.
            </span>
          </label>
          {errors.acceptTerms && <p className="text-sm text-danger" role="alert">{errors.acceptTerms.message}</p>}
          <Button type="submit" size="lg" className="w-full" loading={submitting} disabled={blocked}>
            <Lock className="size-4" /> {payment === "mercadopago" ? "Reservar e pagar online" : "Confirmar reserva"}
          </Button>
          <p className="text-center text-xs text-muted">
            Depois de confirmar, você poderá enviar o resumo da reserva para o nosso WhatsApp.
          </p>
        </Card>
      </div>
    </form>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <Card className="p-5 sm:p-7">
      <h2 className="mb-5 flex items-center gap-3 text-lg font-semibold">
        <span className="grid size-7 place-items-center rounded-full bg-ink text-xs text-white">{n}</span>
        {title}
      </h2>
      {children}
    </Card>
  );
}

type ChoiceProps = React.InputHTMLAttributes<HTMLInputElement> & {
  icon: React.ReactNode;
  title: string;
  description: string;
  extra?: string;
};

function ChoiceCard({ icon, title, description, extra, checked, ...input }: ChoiceProps) {
  return (
    <label
      className={cn(
        "relative flex cursor-pointer flex-col gap-2 rounded-2xl border bg-white p-4 transition active:scale-[0.99]",
        checked ? "border-ink ring-1 ring-ink" : "border-line hover:border-ink/30",
      )}
    >
      <input type="radio" className="sr-only" checked={checked} {...input} />
      <span className="flex items-center justify-between">
        <span className={cn("grid size-9 place-items-center rounded-xl", checked ? "bg-ink text-white" : "bg-ice text-ink")}>{icon}</span>
        {extra && <span className="text-sm font-medium">{extra}</span>}
      </span>
      <span className="font-medium">{title}</span>
      <span className="text-sm text-muted">{description}</span>
    </label>
  );
}
