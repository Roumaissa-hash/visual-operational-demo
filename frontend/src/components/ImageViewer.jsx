import { Camera } from "lucide-react";

export default function ImageViewer({ imageUrl, analyzed }) {
  return (
    <section className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <div className="flex items-center gap-3"><Camera className="text-cyan" size={20} /><div><p className="eyebrow">Zone 102 Camera</p><h2 className="mt-1 font-bold">{analyzed ? "Annotated Analysis" : "Image Preview"}</h2></div></div>
        <span className="rounded-full bg-slate-800 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">{analyzed ? "AI overlay active" : "Awaiting analysis"}</span>
      </div>
      <div className="flex min-h-[320px] items-center justify-center bg-[#050d17] p-4">
        {imageUrl ? <img src={imageUrl} alt="Zone 102 analysis" className="max-h-[620px] w-full rounded-lg object-contain" /> : <div className="text-center"><Camera className="mx-auto text-slate-700" size={42} /><p className="mt-3 text-sm text-slate-600">Upload or select an image to begin</p></div>}
      </div>
    </section>
  );
}
