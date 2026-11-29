import type { ReactNode } from "react";

// D-04, D-05, D-06. Per D-11 this content lives on the landing page only (no separate tab/page).
const ITEMS: { title: string; desc: string; demo: ReactNode }[] = [
  {
    title: "서버 고르기를 도와줘요",
    desc: "DB와 배포 서비스는 저마다 장단점이 있어요. Railway는 화면이 쉽고, AWS는 저렴하지만 설정을 잘못하면 요금이 크게 나올 수 있어요. AI가 이런 차이를 알고 골라요.",
    demo: (
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-[15px]">
        <dt className="font-bold">Railway</dt>
        <dd className="text-mute">화면이 쉬워요. 처음 배포할 때 좋아요.</dd>
        <dt className="font-bold">AWS</dt>
        <dd className="text-mute">저렴하지만 설정을 잘못하면 요금이 크게 나와요.</dd>
      </dl>
    ),
  },
  {
    title: "위험한 명령은 실행 전에 막아요",
    desc: "AI는 서버 상태를 확인만 할 수 있어요. 서비스를 멈추거나 데이터를 지우는 명령은 차단돼요.",
    demo: (
      <div className="flex flex-col gap-3">
        <p className="bg-bg-alt px-4 py-3 font-mono text-sm text-ink">DROP TABLE users;</p>
        <p className="text-[15px] font-semibold text-[#e52222]">실행 전에 막았어요. 데이터는 그대로예요.</p>
      </div>
    ),
  },
  {
    title: "API 키는 암호화해서 보관해요",
    desc: "키를 코드나 대화창에 그대로 남기지 않아요. 암호화해 두었다가 필요할 때만 꺼내 써요.",
    demo: (
      <div className="flex flex-col gap-3">
        <p className="bg-bg-alt px-4 py-3 font-mono text-sm text-ink">OPENAI_API_KEY = ••••••••••••</p>
        <p className="text-[15px] font-semibold text-accent">암호화해서 보관 중이에요.</p>
      </div>
    ),
  },
];

// Chapter "안전" (#safety): the three safety features, each with a small example.
export function SafetyContent() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <h3 className="text-3xl font-bold tracking-[-0.02em] md:text-[40px]">처음이어도 안전하게</h3>
        <p className="max-w-[640px] text-lg leading-relaxed text-mute">
          서버 설정과 비밀 키 관리는 처음 하는 분이 가장 많이 실수하는 부분이에요. AI Kit이 대신 챙겨요.
        </p>
      </div>
      <ul className="flex flex-col gap-12">
        {ITEMS.map((it) => (
          <li key={it.title} className="flex flex-col gap-5 border-t border-line pt-8">
            <div className="flex flex-col gap-2">
              <p className="text-[22px] font-bold md:text-[26px]">{it.title}</p>
              <p className="max-w-[640px] text-[17px] leading-relaxed text-mute">{it.desc}</p>
            </div>
            <div className="max-w-[640px] border border-line bg-white p-6">{it.demo}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
