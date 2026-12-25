"use client";
import { useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import axios from "axios";
import { profile } from "@/data/portfolio";

// Same limits as the terminal-style form and /api/contact, in plainer words
const schema = Yup.object({
  fullName: Yup.string().trim().min(2, "Please enter your full name").max(80, "Please use 80 characters or fewer").required("Please enter your name"),
  email: Yup.string().trim().email("That email address doesn't look right").required("Please enter your email"),
  subject: Yup.string().trim().max(120, "Please use 120 characters or fewer"),
  msg: Yup.string().trim().min(10, "Please write at least 10 characters").max(2000, "Please use 2,000 characters or fewer").required("Please write a message"),
});

function Field({ formik, name, label, as: Tag = "input", ...props }) {
  const error = formik.touched[name] && formik.errors[name];
  const id = `calm-${name}`;
  return (
    <div>
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <Tag
        id={id}
        {...formik.getFieldProps(name)}
        disabled={formik.isSubmitting}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="mt-1 block w-full resize-y border-b-2 border-bg/45 bg-transparent py-2 text-lg text-bg outline-none focus:border-bg"
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 font-medium text-[#9c1c10]">
          {error}
        </p>
      )}
    </div>
  );
}

export default function ContactForm() {
  const [result, setResult] = useState(null);
  const formik = useFormik({
    initialValues: { fullName: "", email: "", subject: "", msg: "", website: "" },
    validationSchema: schema,
    onSubmit: async (values, { resetForm }) => {
      setResult(null);
      try {
        await axios.post("/api/contact", values, { timeout: 15000 });
        resetForm();
        setResult({ ok: true, text: "Message sent. I usually reply within a day." });
      } catch (err) {
        setResult({ ok: false, text: err.response?.data?.error || `The message didn't go through. Please email me at ${profile.email}.` });
      }
    },
  });

  return (
    <form onSubmit={formik.handleSubmit} noValidate className="relative space-y-7">
      <div className="grid gap-7 sm:grid-cols-2">
        <Field formik={formik} name="fullName" label="Your name" autoComplete="name" />
        <Field formik={formik} name="email" label="Your email" type="email" autoComplete="email" />
      </div>
      <Field formik={formik} name="subject" label="Subject (optional)" />
      <Field formik={formik} name="msg" label="Message" as="textarea" rows={4} />

      {/* Honeypot: hidden from people, bots tend to fill it in */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <input type="text" tabIndex={-1} autoComplete="off" {...formik.getFieldProps("website")} />
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button
          type="submit"
          disabled={formik.isSubmitting}
          className="bg-[#2438f5] px-7 py-3 font-semibold text-ink transition-colors hover:bg-bg focus-visible:outline-bg disabled:opacity-70"
        >
          {formik.isSubmitting ? "Sending…" : "Send message"}
        </button>
        <p role="status" className={`font-medium ${result && !result.ok ? "text-[#9c1c10]" : ""}`}>
          {result?.text}
        </p>
      </div>
    </form>
  );
}
