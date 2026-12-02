import { HeadObjectCommand, S3Client } from "@aws-sdk/client-s3";

export const runtime = "nodejs";

const requiredDocuments = ["ijazah", "identitas", "pasfoto", "rapor"];

function jsonError(message, status) {
  return Response.json({ error: message }, { status });
}

export async function POST(request) {
  const accessToken = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) return jsonError("Silakan masuk untuk mengirim pendaftaran.", 401);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucketName = process.env.R2_BUCKET_NAME;
  if (!supabaseUrl || !supabaseKey || !serviceRoleKey) {
    return jsonError("Konfigurasi server Supabase belum lengkap.", 503);
  }
  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName) {
    return jsonError("Konfigurasi Cloudflare R2 belum lengkap.", 503);
  }

  const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${accessToken}`
    },
    cache: "no-store"
  });
  if (!userResponse.ok) return jsonError("Sesi masuk tidak valid.", 401);
  const user = await userResponse.json();
  if (!user.id) return jsonError("Sesi masuk tidak valid.", 401);

  const profileQuery = new URLSearchParams({
    select: "registration_number,documents,verification,result",
    user_id: `eq.${user.id}`,
    role: "eq.applicant",
    limit: "1"
  });
  const profileResponse = await fetch(`${supabaseUrl}/rest/v1/profiles?${profileQuery}`, {
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${accessToken}`
    },
    cache: "no-store"
  });
  if (!profileResponse.ok) {
    console.error("Supabase gagal memvalidasi profil sebelum finalisasi.", await profileResponse.text());
    return jsonError("Tidak dapat memvalidasi profil pendaftar.", 502);
  }
  const profiles = await profileResponse.json();
  const profile = profiles[0];
  if (!profile) return jsonError("Profil pendaftar tidak ditemukan.", 403);
  if (!["Draft", "Perlu perbaikan"].includes(profile.verification) || profile.result !== "Belum diumumkan") {
    return jsonError("Pendaftaran hanya dapat dikirim saat berstatus draft atau perlu perbaikan.", 409);
  }

  const documentKeys = requiredDocuments.map((type) => profile.documents?.[type]);
  if (documentKeys.some((key, index) =>
    typeof key !== "string"
      || !key.startsWith(`${profile.registration_number}/${requiredDocuments[index]}-`)
  )) {
    return jsonError("Unggah semua dokumen wajib sebelum mengirim pendaftaran.", 400);
  }

  const client = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey }
  });
  try {
    for (let index = 0; index < documentKeys.length; index += 1) {
      try {
        await client.send(new HeadObjectCommand({
          Bucket: bucketName,
          Key: documentKeys[index]
        }));
      } catch (error) {
        if (error.name === "NotFound" || error.name === "NoSuchKey") {
          return jsonError(`Berkas ${requiredDocuments[index]} tidak ditemukan di penyimpanan. Unggah ulang sebelum mengirim.`, 409);
        }
        console.error(`Gagal memeriksa berkas ${requiredDocuments[index]} di Cloudflare R2.`, error);
        return jsonError("Tidak dapat memeriksa berkas di penyimpanan.", 502);
      }
    }
  } finally {
    client.destroy();
  }

  let submitResponse;
  try {
    submitResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/submit_pmb_application`, {
      method: "POST",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ p_user_id: user.id }),
      cache: "no-store"
    });
  } catch (error) {
    console.error("Server gagal mengirim finalisasi ke Supabase.", error);
    return jsonError("Gagal menyimpan finalisasi ke database. Silakan coba lagi.", 502);
  }

  if (!submitResponse.ok) {
    let responseBody = null;
    try {
      responseBody = await submitResponse.json();
    } catch (error) {
      console.error("Respons finalisasi Supabase bukan JSON yang valid.", error);
    }
    const message = responseBody?.message || "Biodata belum lengkap atau finalisasi gagal disimpan.";
    console.error("Supabase menolak finalisasi pendaftaran.", message);
    return jsonError(message, submitResponse.status === 400 ? 400 : 502);
  }

  return Response.json({
    ok: true,
    registration_number: profile.registration_number,
    verification: "Diajukan"
  });
}
