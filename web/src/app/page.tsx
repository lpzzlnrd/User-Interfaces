import { connection } from "next/server";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type Health = {
  status: string;
  db: boolean;
};

async function getHealth(): Promise<Health | null> {
  // Se consulta en cada petición, nunca durante el build.
  await connection();
  const apiUrl = process.env.API_URL ?? "http://localhost:4000";

  try {
    const response = await fetch(`${apiUrl}/api/health`, {
      signal: AbortSignal.timeout(5000),
    });
    return response.ok ? ((await response.json()) as Health) : null;
  } catch {
    return null;
  }
}

async function HealthStatus() {
  const health = await getHealth();

  if (!health) {
    return <Badge variant="destructive">API no disponible</Badge>;
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Badge>API: {health.status}</Badge>
      <Badge variant={health.db ? "secondary" : "destructive"}>
        Base de datos: {health.db ? "conectada" : "sin conexión"}
      </Badge>
    </div>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-8 px-6 py-16">
      <h1 className="text-4xl font-semibold tracking-tight">
        Métodos Cuantitativos
      </h1>
      <Card>
        <CardHeader>
          <CardTitle>Estado del sistema</CardTitle>
          <CardDescription>
            Respuesta de /api/health obtenida desde el servidor.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<Skeleton className="h-5 w-56" />}>
            <HealthStatus />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
