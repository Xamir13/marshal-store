"use client";

import { useState } from "react";
import { ArrowLeftRight, Check, Clock3, Copy, MapPin, Phone } from "lucide-react";

const PHONE = "09133941713";

function MarshallMark() {
  return (
    <svg viewBox="0 0 68 37" className="contact-profile-card__mark" aria-hidden="true">
      <path
        d="M12 7 L21 7 L32 17 L32 18 L25 20 L20 16 L19 17 L19 23 L14 26 L12 26 Z M39 16 L49 7 L59 7 L59 13 L46 14 L45 15 Z M50 20 L53 19 L59 19 L59 31 L58 32 L51 32 Z"
        fill="#0a255a"
      />
      <path
        d="M8 32.5 C14 28.5 19 25.5 24 23.2 C29 20.9 31 20.5 34 20 C37 19.5 42.5 17 47 16.5 C52 16 60 14.8 67 15 L67 16 C62 16.1 56 16.7 52 17.2 C48 17.7 41 20 34 23 C27 26 22 30 17 31.7 C13 33.1 10 33.3 8 33.4 Z"
        fill="#d01e21"
      />
    </svg>
  );
}

export function ContactProfileCard() {
  const [flipped, setFlipped] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copyPhone() {
    try {
      await navigator.clipboard.writeText(PHONE);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `tel:${PHONE}`;
    }
  }

  return (
    <section className="contact-profile" aria-label="اطلاعات فروشنده">
      <div className={`contact-profile__scene${flipped ? " is-flipped" : ""}`}>
        <article className="contact-profile__face contact-profile__front">
          <div className="contact-profile__front-glow" aria-hidden="true" />
          <div className="contact-profile__front-content">
            <div className="contact-profile__logo-wrap">
              <MarshallMark />
            </div>
            <div className="contact-profile__identity">
              <h2>علی صالحی</h2>
              <p>فروشنده و پخش کننده لوازم خانگی</p>
            </div>
          </div>
          <button
            type="button"
            className="contact-profile__flip-hint"
            onClick={() => setFlipped(true)}
            aria-label="مشاهده اطلاعات تماس در پشت کارت"
          >
            مشاهده اطلاعات تماس
            <ArrowLeftRight size={17} aria-hidden="true" />
          </button>
          <span className="contact-profile__shine" aria-hidden="true" />
        </article>

        <article className="contact-profile__face contact-profile__back" aria-hidden={!flipped}>
          <div className="contact-profile__back-heading">
            <span>راه‌های ارتباطی</span>
            <span className="contact-profile__back-line" />
          </div>

          <button
            type="button"
            className="contact-profile__phone"
            onClick={copyPhone}
            aria-label="کپی شماره 09133941713"
          >
            <span className="contact-profile__detail-icon"><Phone size={19} /></span>
            <span dir="ltr" className="contact-profile__phone-number">{PHONE}</span>
            <span className="contact-profile__copy-icon">
              {copied ? <Check size={18} /> : <Copy size={18} />}
            </span>
          </button>
          <p className="contact-profile__copy-status" aria-live="polite">
            {copied ? "شماره کپی شد" : "برای کپی شماره لمس کنید"}
          </p>

          <div className="contact-profile__details">
            <div className="contact-profile__detail">
              <span className="contact-profile__detail-icon"><MapPin size={19} /></span>
              <p>فقط کوچه یخچال نبش بن بست</p>
            </div>
            <div className="contact-profile__detail">
              <span className="contact-profile__detail-icon"><Clock3 size={19} /></span>
              <p>شنبه تا پنجشنبه، ۹ تا ۲۲</p>
            </div>
          </div>

          <button
            type="button"
            className="contact-profile__flip-hint"
            onClick={() => setFlipped(false)}
            aria-label="بازگشت به روی کارت"
          >
            بازگشت به روی کارت
            <ArrowLeftRight size={17} aria-hidden="true" />
          </button>
        </article>
      </div>
    </section>
  );
}
