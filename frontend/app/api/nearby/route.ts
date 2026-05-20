// Cette route est remplacée par l'API Django
// NEXT_PUBLIC_API_URL/pharmacies/nearby/?lat=...&lng=...
export async function GET() {
  return new Response(JSON.stringify({ message: 'Utilisez le backend Django' }), { status: 200 });
}
