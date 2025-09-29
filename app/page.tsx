'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

export default function Home() {
  // 홀/예약/폼 상태
  const [halls, setHalls] = useState<any[]>([]);
  const [hallId, setHallId] = useState<number | null>(null);
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [bookings, setBookings] = useState<any[]>([]);
  const [form, setForm] = useState({ title: '', desc: '', start: '10:00', end: '12:00', name: '' });
  const [msg, setMsg] = useState<string>('');

  // 1) 홀 목록 가져오기
  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.from('halls').select('*').order('id');
      if (!error) {
        setHalls(data ?? []);
        if (data?.length && hallId === null) setHallId(data[0].id);
      } else {
        setMsg('에러: ' + error.message);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2) 특정 날짜의 예약 목록
  useEffect(() => {
    (async () => {
      if (!hallId) return;
      const startISO = new Date(`${date}T00:00:00`).toISOString();
      const endISO = new Date(`${date}T23:59:59`).toISOString();
      const { data, error } = await supabase
        .from('bookings')
        .select('id,title,starts_at,ends_at,requester_name')
        .eq('hall_id', hallId)
        .gte('starts_at', startISO)
        .lte('ends_at', endISO)
        .order('starts_at');
      if (!error) setBookings(data ?? []);
      else setMsg('에러: ' + error.message);
    })();
  }, [hallId, date]);

  // 3) 예약 생성
  async function createBooking() {
    setMsg('');
    if (!hallId) return;
    const startsAt = new Date(`${date}T${form.start}:00`).toISOString();
    const endsAt = new Date(`${date}T${form.end}:00`).toISOString();

    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        hallId,
        requesterName: form.email,
        title: form.title,
        description: form.desc,
        startsAt,
        endsAt,
      }),
    });

    if (res.ok) {
      setMsg('예약 완료!');
      // 목록 갱신
      const startISO = new Date(`${date}T00:00:00`).toISOString();
      const endISO = new Date(`${date}T23:59:59`).toISOString();
      const { data } = await supabase
        .from('bookings')
        .select('id,title,starts_at,ends_at')
        .eq('hall_id', hallId)
        .gte('starts_at', startISO)
        .lte('ends_at', endISO)
        .order('starts_at');
      setBookings(data ?? []);
    } else if (res.status === 409) {
      setMsg('이미 예약된 시간입니다. 다른 시간대를 선택하세요.');
    } else {
      const { error } = await res.json().catch(() => ({ error: '알 수 없는 오류' }));
      setMsg('오류: ' + (error ?? '알 수 없는 오류'));
    }
  }

  return (
    <main style={{ padding: 24, maxWidth: 800, margin: '0 auto' }}>
      <h1 style={{ fontWeight: 700, fontSize: 22, marginBottom: 8 }}>홀 예약</h1>

      {/* 필터 바 */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <select
          value={hallId ?? ''}
          onChange={(e) => setHallId(Number(e.target.value))}
          style={{ padding: 8, border: '1px solid #ccc', borderRadius: 6 }}
        >
          {halls.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          style={{ padding: 8, border: '1px solid #ccc', borderRadius: 6 }}
        />
      </div>

      {/* 예약 현황 */}
      <div style={{ border: '1px solid #ddd', borderRadius: 8, padding: 12, marginBottom: 16 }}>
        <div style={{ fontWeight: 600, marginBottom: 8 }}>예약 현황</div>
        <ul style={{ margin: 0, paddingLeft: 16 }}>
          {bookings.length === 0 && <li style={{ color: '#666' }}>예약 없음</li>}
          {bookings.map((b) => (
            <li key={b.id}>
              {new Date(b.starts_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              ~
              {new Date(b.ends_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} — {b.title}
            </li>
          ))}
        </ul>
      </div>

      {/* 예약 폼 */}
      <div style={{ border: '1px solid #ddd', borderRadius: 8, padding: 12 }}>
        <div style={{ fontWeight: 600, marginBottom: 8 }}>예약 만들기</div>
        <input
          placeholder="제목 (예: 순예배, 일대일, 리더모임 등)"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          style={{ width: '100%', marginBottom: 8, padding: 8, border: '1px solid #ccc', borderRadius: 6 }}
        />
        <textarea
          placeholder="메모 (사용의 목적, 참석인원 등 세부내용)"
          value={form.desc}
          onChange={(e) => setForm({ ...form, desc: e.target.value })}
          style={{ width: '100%', marginBottom: 8, padding: 8, border: '1px solid #ccc', borderRadius: 6 }}
        />
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <input
            type="time"
            value={form.start}
            onChange={(e) => setForm({ ...form, start: e.target.value })}
            style={{ padding: 8, border: '1px solid #ccc', borderRadius: 6 }}
          />
          <input
            type="time"
            value={form.end}
            onChange={(e) => setForm({ ...form, end: e.target.value })}
            style={{ padding: 8, border: '1px solid #ccc', borderRadius: 6 }}
          />
          <input
            placeholder="신청자 이름과 연락처를 적어주세요"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            style={{ flex: 1, padding: 8, border: '1px solid #ccc', borderRadius: 6 }}
          />
        </div>
        <button onClick={createBooking} style={{ padding: '8px 16px', background: '#111', color: '#fff', borderRadius: 6 }}>
          예약하기
        </button>
        {msg && <div style={{ marginTop: 8 }}>{msg}</div>}
      </div>
    </main>
  );
}
