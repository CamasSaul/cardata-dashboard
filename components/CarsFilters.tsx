"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, TextInput, Select, SelectItem, Flex } from "@/components/ui";

export type FilterOptions = {
  makes: string[];
  bodyTypes: string[];
  fuelTypes: string[];
  transmissions: string[];
};

const ANY = "__any__";

export default function CarsFilters({ options }: { options: FilterOptions }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(sp.get("search") ?? "");
  const [make, setMake] = useState(sp.get("make") ?? ANY);
  const [fuelType, setFuelType] = useState(sp.get("fuel_type") ?? ANY);
  const [transmission, setTransmission] = useState(sp.get("transmission") ?? ANY);
  const [bodyType, setBodyType] = useState(sp.get("body_type") ?? ANY);
  const [yearMin, setYearMin] = useState(sp.get("year_min") ?? "");
  const [yearMax, setYearMax] = useState(sp.get("year_max") ?? "");
  const [priceMin, setPriceMin] = useState(sp.get("price_min") ?? "");
  const [priceMax, setPriceMax] = useState(sp.get("price_max") ?? "");

  function apply() {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (make !== ANY) params.set("make", make);
    if (fuelType !== ANY) params.set("fuel_type", fuelType);
    if (transmission !== ANY) params.set("transmission", transmission);
    if (bodyType !== ANY) params.set("body_type", bodyType);
    if (yearMin.trim()) params.set("year_min", yearMin.trim());
    if (yearMax.trim()) params.set("year_max", yearMax.trim());
    if (priceMin.trim()) params.set("price_min", priceMin.trim());
    if (priceMax.trim()) params.set("price_max", priceMax.trim());
    const sort = sp.get("sort");
    const order = sp.get("order");
    if (sort) params.set("sort", sort);
    if (order) params.set("order", order);
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  }

  function clear() {
    setSearch("");
    setMake(ANY);
    setFuelType(ANY);
    setTransmission(ANY);
    setBodyType(ANY);
    setYearMin("");
    setYearMax("");
    setPriceMin("");
    setPriceMax("");
    startTransition(() => router.push(pathname));
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
      className="space-y-3"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <TextInput
          placeholder="Buscar marca, modelo, versión, ubicación…"
          value={search}
          onValueChange={setSearch}
        />
        <Select value={make} onValueChange={setMake} placeholder="Marca">
          <SelectItem value={ANY}>Todas las marcas</SelectItem>
          {options.makes.map((m) => (
            <SelectItem key={m} value={m}>
              {m}
            </SelectItem>
          ))}
        </Select>
        <Select value={fuelType} onValueChange={setFuelType} placeholder="Combustible">
          <SelectItem value={ANY}>Cualquier combustible</SelectItem>
          {options.fuelTypes.map((m) => (
            <SelectItem key={m} value={m}>
              {m}
            </SelectItem>
          ))}
        </Select>
        <Select value={transmission} onValueChange={setTransmission} placeholder="Transmisión">
          <SelectItem value={ANY}>Cualquier transmisión</SelectItem>
          {options.transmissions.map((m) => (
            <SelectItem key={m} value={m}>
              {m}
            </SelectItem>
          ))}
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Select value={bodyType} onValueChange={setBodyType} placeholder="Carrocería">
          <SelectItem value={ANY}>Cualquier carrocería</SelectItem>
          {options.bodyTypes.map((m) => (
            <SelectItem key={m} value={m}>
              {m}
            </SelectItem>
          ))}
        </Select>
        <TextInput type="number" placeholder="Año mín." value={yearMin} onValueChange={setYearMin} />
        <TextInput type="number" placeholder="Año máx." value={yearMax} onValueChange={setYearMax} />
        <TextInput type="number" placeholder="Precio mín." value={priceMin} onValueChange={setPriceMin} />
        <TextInput type="number" placeholder="Precio máx." value={priceMax} onValueChange={setPriceMax} />
        <Flex className="gap-2">
          <Button type="submit" loading={isPending} className="flex-1">
            Filtrar
          </Button>
          <Button type="button" variant="secondary" onClick={clear}>
            Limpiar
          </Button>
        </Flex>
      </div>
    </form>
  );
}
