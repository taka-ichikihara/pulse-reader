import Link from "next/link";
import { XCircle } from "lucide-react";

export default function PaymentCancelPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <XCircle size={64} className="text-gray-500 mx-auto mb-6" />
        <h1 className="text-3xl font-bold text-white mb-3">
          Pagamento cancelado
        </h1>
        <p className="text-gray-400 mb-8">
          Nenhuma cobrança foi feita. Você pode assinar quando quiser.
        </p>
        <Link
          href="/pricing"
          className="inline-block px-8 py-3 bg-white text-black font-semibold rounded-xl hover:bg-gray-100 transition"
        >
          Ver planos
        </Link>
      </div>
    </div>
  );
}
