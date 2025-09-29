import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseClient';

export async function POST(req: NextRequest) {
  try {
    const { hallId, userEmail, title, description, startsAt, endsAt } = await req.json();

    if (!hallId || !userEmail || !title || !startsAt || !endsAt) {
      return NextResponse.json({ error: '필수값 누락' }, { status: 400 });
    }

    // 사용자 upsert
    const { data: user, error: userErr } = await supabase
      .from('app_users')
      .upsert({ email: userEmail }, { onConflict: 'email' })
      .select()
      .single();
    if (userErr) throw userErr;

    // 겹침 체크
    const { data: overlap } = await supabase.rpc('check_overlap', {
      p_hall_id: hallId,
      p_start: startsAt,
      p_end: endsAt,
    });
    if (overlap && overlap.length) {
      return NextResponse.json({ error: '해당 시간에 이미 예약이 있습니다.' }, { status: 409 });
    }

    // 예약 생성
    const { error: insErr } = await supabase.from('bookings').insert({
      hall_id: hallId,
      user_id: user.id,
      title,
      description,
      starts_at: startsAt,
      ends_at: endsAt,
      status: 'approved',
    });
    if (insErr) throw insErr;

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? '서버 오류' }, { status: 500 });
  }
}
