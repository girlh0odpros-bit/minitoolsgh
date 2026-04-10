import React, { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trash2, Plus, Wallet, Receipt, Package } from "lucide-react";

type BudgetItem = {
  id: number;
  name: string;
  category: string;
  price: number;
};

type StockMap = Record<string, number>;

type ChangeLine = {
  value: number;
  count: number;
};

const defaultCategories = ["Mobilier", "Déco", "Matériel", "Travaux", "Stock", "Autre"];
const denominations = [100, 50, 20, 10, 5, 2, 1, 0.25, 0.1, 0.05];

function formatMoney(value: number) {
  return new Intl.NumberFormat("fr-CA", {
    style: "currency",
    currency: "CAD",
  }).format(Number.isFinite(value) ? value : 0);
}

function toCents(value: number) {
  return Math.round(value * 100);
}

function fromCents(cents: number) {
  return cents / 100;
}

function getLabel(value: number) {
  if (value >= 5) return `${formatMoney(value)} · billet`;
  return `${formatMoney(value)} · pièce`;
}

function computeChange(changeDue: number, stock: StockMap) {
  let remaining = toCents(changeDue);
  const result: ChangeLine[] = [];

  for (const denom of denominations) {
    const denomCents = toCents(denom);
    const available = Math.max(0, stock[String(denom)] ?? 0);

    if (available === 0 || remaining <= 0) {
      continue;
    }

    const needed = Math.floor(remaining / denomCents);
    const used = Math.min(needed, available);

    if (used > 0) {
      result.push({ value: denom, count: used });
      remaining -= used * denomCents;
    }
  }

  return {
    breakdown: result,
    exact: remaining === 0,
    remaining: fromCents(remaining),
  };
}

export default function GHBudgetAndCashTools() {
  const [items, setItems] = useState<BudgetItem[]>([
    { id: 1, name: "Lumières", category: "Déco", price: 500 },
    { id: 2, name: "Peinture", category: "Travaux", price: 20 },
  ]);
  const [name, setName] = useState("");
  const [category, setCategory] = useState(defaultCategories[0]);
  const [price, setPrice] = useState("");
  const [totalToPay, setTotalToPay] = useState("");
  const [amountGiven, setAmountGiven] = useState("");
  const [stock, setStock] = useState<StockMap>({
    "100": 0,
    "50": 0,
    "20": 4,
    "10": 4,
    "5": 8,
    "2": 8,
    "1": 10,
    "0.25": 20,
    "0.1": 20,
    "0.05": 20,
  });

  const totalBudget = useMemo(() => items.reduce((sum, item) => sum + item.price, 0), [items]);

  const categoryTotals = useMemo(() => {
    const map: Record<string, number> = {};

    for (const item of items) {
      map[item.category] = (map[item.category] || 0) + item.price;
    }

    return map;
  }, [items]);

  const summaryText = useMemo(() => {
    if (!items.length) return "Aucune dépense ajoutée.";

    const lines = items.map((item) => `- ${item.name} (${item.category}) : ${formatMoney(item.price)}`);

    return `${lines.join("\n")}\n\nTotal estimé : ${formatMoney(totalBudget)}`;
  }, [items, totalBudget]);

  const addItem = () => {
    const numericPrice = Number(price);

    if (!name.trim() || Number.isNaN(numericPrice) || numericPrice < 0) {
      return;
    }

    setItems((current) => [
      ...current,
      {
        id: Date.now(),
        name: name.trim(),
        category,
        price: numericPrice,
      },
    ]);
    setName("");
    setPrice("");
  };

  const removeItem = (id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  };

  const changeDue = useMemo(() => {
    const total = Number(totalToPay);
    const given = Number(amountGiven);

    if (Number.isNaN(total) || Number.isNaN(given)) {
      return 0;
    }

    return Math.max(0, given - total);
  }, [totalToPay, amountGiven]);

  const changePlan = useMemo(() => computeChange(changeDue, stock), [changeDue, stock]);

  const copySummary = async () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(summaryText);
    }
  };

  return (
    <div className="min-h-screen bg-black p-4 text-white md:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="space-y-3 rounded-[2rem] border border-[#ebfbbc]/20 bg-[#111111] p-6 shadow-[0_0_40px_rgba(235,251,188,0.08)]">
          <div className="inline-flex w-fit items-center rounded-full border border-[#ebfbbc]/30 bg-[#ebfbbc]/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.22em] text-[#ebfbbc]">
            Girlhood internal tools
          </div>
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">GH mini tools</h1>
          <p className="max-w-2xl text-sm leading-6 text-white/65">
            Un espace simple pour estimer ton budget local et calculer la monnaie avec ton vrai stock de caisse.
          </p>
        </div>

        <Tabs defaultValue="budget" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 rounded-2xl border border-white/10 bg-[#111111] p-1">
            <TabsTrigger
              value="budget"
              className="rounded-xl text-white/65 data-[state=active]:bg-[#ebfbbc] data-[state=active]:text-black"
            >
              Budget local
            </TabsTrigger>
            <TabsTrigger
              value="cash"
              className="rounded-xl text-white/65 data-[state=active]:bg-[#ebfbbc] data-[state=active]:text-black"
            >
              Monnaie cash
            </TabsTrigger>
          </TabsList>

          <TabsContent value="budget" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
              <Card className="rounded-3xl border border-white/10 bg-[#111111] text-white shadow-[0_0_30px_rgba(0,0,0,0.25)]">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl text-[#ebfbbc]">
                    <Package className="h-5 w-5" /> Ajouter une dépense
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="space-y-2 md:col-span-1">
                      <Label className="text-white/75">Nom</Label>
                      <Input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ex. fauteuil, lampe, peinture"
                        className="border-white/10 bg-black text-white placeholder:text-white/30 focus-visible:ring-[#ebfbbc]"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-white/75">Catégorie</Label>
                      <Select value={category} onValueChange={setCategory}>
                        <SelectTrigger className="border-white/10 bg-black text-white focus:ring-[#ebfbbc]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="border-white/10 bg-[#111111] text-white">
                          {defaultCategories.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-white/75">Prix</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder="0.00"
                        className="border-white/10 bg-black text-white placeholder:text-white/30 focus-visible:ring-[#ebfbbc]"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") addItem();
                        }}
                      />
                    </div>
                  </div>

                  <Button onClick={addItem} className="rounded-2xl bg-[#ebfbbc] text-black hover:bg-[#e3f57a]">
                    <Plus className="mr-2 h-4 w-4" /> Ajouter
                  </Button>
                </CardContent>
              </Card>

              <Card className="rounded-3xl border border-white/10 bg-[#111111] text-white shadow-[0_0_30px_rgba(0,0,0,0.25)]">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl text-[#ebfbbc]">
                    <Receipt className="h-5 w-5" /> Résumé
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-2xl border border-[#ebfbbc]/15 bg-[#ebfbbc]/10 p-4">
                    <p className="text-sm text-white/60">Total estimé</p>
                    <p className="text-3xl font-semibold text-[#ebfbbc]">{formatMoney(totalBudget)}</p>
                  </div>

                  <div className="space-y-2">
                    {Object.entries(categoryTotals).length === 0 ? (
                      <p className="text-sm text-white/45">Aucune catégorie pour l’instant.</p>
                    ) : (
                      Object.entries(categoryTotals).map(([cat, value]) => (
                        <div
                          key={cat}
                          className="flex items-center justify-between rounded-2xl border border-white/10 bg-black px-4 py-3"
                        >
                          <span className="text-sm text-white/75">{cat}</span>
                          <span className="font-medium text-[#ebfbbc]">{formatMoney(value)}</span>
                        </div>
                      ))
                    )}
                  </div>

                  <Button
                    variant="outline"
                    onClick={copySummary}
                    className="rounded-2xl border-[#ebfbbc]/30 bg-transparent text-[#ebfbbc] hover:bg-[#ebfbbc] hover:text-black"
                  >
                    Copier le résumé
                  </Button>
                </CardContent>
              </Card>
            </div>

            <Card className="rounded-3xl border border-white/10 bg-[#111111] text-white shadow-[0_0_30px_rgba(0,0,0,0.25)]">
              <CardHeader>
                <CardTitle className="text-[#ebfbbc]">Liste des dépenses</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {items.length === 0 ? (
                    <p className="text-sm text-white/45">Aucune dépense ajoutée.</p>
                  ) : (
                    items.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-black p-4 md:flex-row md:items-center md:justify-between"
                      >
                        <div>
                          <p className="font-medium text-white">{item.name}</p>
                          <p className="text-sm text-white/45">{item.category}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <p className="font-semibold text-[#ebfbbc]">{formatMoney(item.price)}</p>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="rounded-2xl text-white/65 hover:bg-white/5 hover:text-[#ebfbbc]"
                            onClick={() => removeItem(item.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="cash" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
              <Card className="rounded-3xl border border-white/10 bg-[#111111] text-white shadow-[0_0_30px_rgba(0,0,0,0.25)]">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl text-[#ebfbbc]">
                    <Wallet className="h-5 w-5" /> Paiement et rendu
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-white/75">Total à payer</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={totalToPay}
                      onChange={(e) => setTotalToPay(e.target.value)}
                      placeholder="Ex. 39.38"
                      className="border-white/10 bg-black text-white placeholder:text-white/30 focus-visible:ring-[#ebfbbc]"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-white/75">Montant donné par la cliente</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={amountGiven}
                      onChange={(e) => setAmountGiven(e.target.value)}
                      placeholder="Ex. 60.00"
                      className="border-white/10 bg-black text-white placeholder:text-white/30 focus-visible:ring-[#ebfbbc]"
                    />
                  </div>

                  <div className="rounded-2xl border border-[#ebfbbc]/15 bg-[#ebfbbc]/10 p-4">
                    <p className="text-sm text-white/60">Monnaie à rendre</p>
                    <p className="text-3xl font-semibold text-[#ebfbbc]">{formatMoney(changeDue)}</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-3xl border border-white/10 bg-[#111111] text-white shadow-[0_0_30px_rgba(0,0,0,0.25)]">
                <CardHeader>
                  <CardTitle className="text-[#ebfbbc]">Stock réel de caisse</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {denominations.map((denom) => (
                    <div key={denom} className="space-y-2 rounded-2xl border border-white/10 bg-black p-3">
                      <Label className="text-white/75">{getLabel(denom)}</Label>
                      <Input
                        type="number"
                        min="0"
                        value={stock[String(denom)] ?? 0}
                        onChange={(e) => {
                          const nextValue = Math.max(0, Number(e.target.value) || 0);
                          setStock((current) => ({
                            ...current,
                            [String(denom)]: nextValue,
                          }));
                        }}
                        className="border-white/10 bg-[#111111] text-white placeholder:text-white/30 focus-visible:ring-[#ebfbbc]"
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            <Card className="rounded-3xl border border-white/10 bg-[#111111] text-white shadow-[0_0_30px_rgba(0,0,0,0.25)]">
              <CardHeader>
                <CardTitle className="text-[#ebfbbc]">Plan de rendu proposé</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {changePlan.breakdown.length === 0 ? (
                  <p className="text-sm text-white/45">Entre un paiement pour voir le rendu proposé.</p>
                ) : (
                  <div className="space-y-3">
                    {changePlan.breakdown.map((line) => (
                      <div
                        key={`${line.value}-${line.count}`}
                        className="flex items-center justify-between rounded-2xl border border-white/10 bg-black px-4 py-3"
                      >
                        <span className="text-white/75">{getLabel(line.value)}</span>
                        <span className="font-medium text-[#ebfbbc]">× {line.count}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="rounded-2xl border border-[#ebfbbc]/15 bg-[#ebfbbc]/10 p-4 text-sm text-white/80">
                  {changePlan.exact ? (
                    <p>Rendu exact possible avec ton stock actuel.</p>
                  ) : (
                    <p>
                      Rendu exact impossible avec ton stock actuel. Il manque encore{" "}
                      <span className="font-semibold text-[#ebfbbc]">{formatMoney(changePlan.remaining)}</span>.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
