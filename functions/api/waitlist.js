const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store'
    }
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;

  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: 'Invalid JSON payload.' }, 400);
  }

  const email = String(payload?.email || '').trim().toLowerCase();
  const lessonId = String(payload?.lessonId || '').slice(0, 64);
  const source = String(payload?.source || '/').slice(0, 128);

  if (!EMAIL_RE.test(email) || email.length > 254) {
    return json({ error: 'Please enter a valid email address.' }, 400);
  }

  let alreadyJoined = false;
  if (env.WAITLIST_DB) {
    try {
      await env.WAITLIST_DB.prepare(
        `INSERT INTO waitlist (email, lesson_id, source) VALUES (?1, ?2, ?3)`
      )
        .bind(email, lessonId, source)
        .run();
    } catch (err) {
      const msg = String(err?.message || err);
      if (msg.includes('UNIQUE')) {
        alreadyJoined = true;
      } else {
        return json({ error: 'Database error while saving signup.' }, 500);
      }
    }
  }

  // Optional Resend email delivery when RESEND_API_KEY + RESEND_FROM are configured in Pages env vars
  if (env.RESEND_API_KEY && env.RESEND_FROM && !alreadyJoined) {
    const origin = new URL(request.url).origin;
    const sampleUrl = `${origin}/downloads/mandarin-100-fix-sample.pdf`;
    try {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: env.RESEND_FROM,
          to: [email],
          subject: 'Your Free Mandarin 100-Fix Sample PDF',
          html: `<p>Thanks for joining the <strong>Mandarin Made Simple</strong> 100-Fix Pack waitlist!</p><p><a href="${sampleUrl}">Download your free sample PDF here</a>.</p>`
        })
      });
    } catch {
      // Do not fail the signup if optional email dispatch fails
    }
  }

  return json({
    ok: true,
    alreadyJoined,
    samplePdfUrl: '/downloads/mandarin-100-fix-sample.pdf',
    message: alreadyJoined
      ? `You're already on the list (${email})!`
      : `Confirmed! ${email} is on the waitlist.`
  });
}
