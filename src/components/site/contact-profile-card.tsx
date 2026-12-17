"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowLeftRight, Check, Clock3, Copy, MapPin, Phone } from "lucide-react";
import { BLUE_HOME_PHONE } from "@/lib/brand-copy";

const PHONE = BLUE_HOME_PHONE;

function BlueHomeMark() {
  return (
    <Image
      src="/brand/blue-home-logo.webp"
      alt="لوگوی بلو هوم"
      width={256}
      height={172}
      className="contact-profile-card__mark"
    />
  );
}

export function ContactProfileCard() {
  const [flipped, setFlipped] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copyPhone() {
    let success = false;

    try {
      if (navigator.clipboard?.writeText && window.isSecureContext) {
        await navigator.clipboard.writeText(PHONE);
        success = true;
      }
    } catch {
      // Continue with the legacy clipboard fallback below.
    }

    if (!success) {
      const textarea = document.createElement("textarea");
      textarea.value = PHONE;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      textarea.style.pointerEvents = "none";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      textarea.setSelectionRange(0, textarea.value.length);
      try {
        success = document.execCommand("copy");
      } catch {
        success = false;
      }
      textarea.remove();
    }

    setCopied(success);
    window.setTimeout(() => setCopied(false), 2200);
  }

  return (
    <section className="contact-profile" aria-label="اطلاعات فروشنده">
      <div className={`contact-profile__scene${flipped ? " is-flipped" : ""}`}>
        <article className="contact-profile__face contact-profile__front">
          <div className="contact-profile__front-glow" aria-hidden="true" />
          <div className="contact-profile__front-content">
            <div className="contact-profile__logo-wrap">
              <BlueHomeMark />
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
            aria-label="مشاهده اطلاعات تماس در پشت کارت" aria-expanded={flipped}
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
              <p>اصفهان، خیابان هاتف، کوچه یخچال، فروشگاه صالحی</p>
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
