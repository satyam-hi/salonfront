"use client";

export default function StarRating({ value = 0, size = "sm", interactive = false, onChange }) {
  const sizes = { sm: "text-sm", md: "text-lg", lg: "text-2xl" };
  return (
    <div className={`inline-flex items-center gap-0.5 ${sizes[size] || sizes.sm}`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={!interactive}
          onClick={() => interactive && onChange?.(star)}
          className={`${interactive ? "cursor-pointer hover:scale-110 transition" : "cursor-default"} ${
            star <= Math.round(value) ? "text-[#C89553]" : "text-stone-300"
          }`}
          aria-label={`${star} star`}
        >
          ★
        </button>
      ))}
    </div>
  );
}
