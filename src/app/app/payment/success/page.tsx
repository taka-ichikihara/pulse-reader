import Link from "next/link";
import { CheckCircle } from "lucide-react";

export default function PaymentSuccessPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <CheckCircle size={64} className="text-green-500 mx-auto mb-6" />
        <h1 className="text-3xl font-bold text-white mb-3">
          Assinatura ativada!
        </h1>
        <p className="text-gray-400 mb-8">
          Seu trial de 7 dias começou agora. Aproveite o Pulse Reader sem limites.
        </p>
        <Link
          href="/app/today"
          className="inline-block px-8 py-3 bg-white text-black font-semibold rounded-xl hover:bg-gray-100 transition"
        >
          Ir para o app
        </Link>
      </div>
    </div>
  );
}
