"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther } from "viem";
import { ConnectButton } from "./ConnectButton";

const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0") as `0x${string}`;
const ABI = [
  { name: "addBusiness", type: "function", stateMutability: "nonpayable", inputs: [{ name: "name", type: "string" }, { name: "category", type: "string" }], outputs: [] },
  { name: "review", type: "function", stateMutability: "payable", inputs: [{ name: "bizId", type: "uint256" }, { name: "rating", type: "uint8" }, { name: "text", type: "string" }], outputs: [] },
  { name: "avgRating", type: "function", stateMutability: "view", inputs: [{ name: "bizId", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "getBusiness", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "owner", type: "address" }, { name: "name", type: "string" }, { name: "category", type: "string" }, { name: "reviewCount", type: "uint256" }, { name: "ratingSum", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getReview", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "bizId", type: "uint256" }, { name: "reviewer", type: "address" }, { name: "rating", type: "uint8" }, { name: "text", type: "string" }, { name: "stake", type: "uint256" }, { name: "refunded", type: "bool" }, { name: "at", type: "uint256" }] }] },
  { name: "getBizReviews", type: "function", stateMutability: "view", inputs: [{ name: "bizId", type: "uint256" }], outputs: [{ type: "uint256[]" }] },
  { name: "totalBusinesses", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;
const fmt = (a: string) => `${a.slice(0,6)}...${a.slice(-4)}`;
const stars = (n: number) => "★".repeat(n) + "☆".repeat(5-n);

function ReviewRow({ id }: { id: bigint }) {
  const { data: r } = useReadContract({ address: ADDR, abi: ABI, functionName: "getReview", args: [id] });
  if (!r) return null;
  return <div className="bg-gray-900 border border-gray-800 rounded-xl px-4 py-3"><div className="flex justify-between"><span className="text-amber-400">{stars(r.rating)}</span><span className="text-xs text-gray-600">{fmt(r.reviewer)}</span></div><p className="text-sm text-gray-400 mt-1">{r.text}</p></div>;
}

export default function App() {
  const { address, isConnected } = useAccount();
  const [tab, setTab] = useState<"view"|"add">("view");
  const [viewId, setViewId] = useState("0");
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [form, setForm] = useState({ name: "", category: "Restaurant" });
  const { data: total, refetch: rTotal } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalBusinesses" });
  const { data: biz, refetch: rB } = useReadContract({ address: ADDR, abi: ABI, functionName: "getBusiness", args: [BigInt(viewId||"0")] });
  const { data: avg } = useReadContract({ address: ADDR, abi: ABI, functionName: "avgRating", args: [BigInt(viewId||"0")] });
  const { data: revs, refetch: rR } = useReadContract({ address: ADDR, abi: ABI, functionName: "getBizReviews", args: [BigInt(viewId||"0")] });
  const { writeContract, data: txHash, isPending, reset } = useWriteContract();
  const { isSuccess, isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: txHash, query: { enabled: !!txHash } });
  useEffect(() => { if(!isSuccess) return; rTotal(); rB(); rR(); reset(); setText(""); setForm({name:"",category:"Restaurant"}); setTab("view"); }, [isSuccess]); // eslint-disable-line
  const busy = isPending || isConfirming;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="text-2xl">⭐</span><span className="font-bold text-lg">Arc Review</span><span className="text-xs bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded-full">{total?.toString() ?? "0"} businesses</span></div>
        <ConnectButton />
      </header>
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center"><h1 className="text-4xl font-extrabold bg-gradient-to-br from-amber-400 to-orange-500 bg-clip-text text-transparent">Reviews ⭐</h1><p className="text-gray-400 text-sm mt-1">Honest reviews, stake-backed</p></div>
        {busy && <div className="text-center text-sm text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl py-3 animate-pulse">{isPending ? "Confirm in wallet..." : "Processing..."}</div>}
        <div className="flex gap-2">{(["view","add"] as const).map(t => <button key={t} onClick={() => setTab(t)} className={`flex-1 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${tab===t?"bg-amber-500 text-black":"bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>{t==="add"?"Add Business":"Review"}</button>)}</div>
        {tab === "add" && <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Business Name</label><input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="Joe's Coffee" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500" /></div>
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Category</label><input value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))} className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500" /></div>
          <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"addBusiness",args:[form.name,form.category]})} disabled={!isConnected||busy||!form.name} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-black hover:opacity-90 disabled:opacity-40">{busy?"...":"Add Business"}</button>
        </div>}
        {tab === "view" && <div className="space-y-4">
          <input value={viewId} onChange={e=>setViewId(e.target.value)} placeholder="Business ID" type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500" />
          {biz && <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-start"><div><h3 className="font-bold text-lg">{biz.name}</h3><p className="text-xs text-gray-500">{biz.category}</p></div><div className="text-right"><div className="text-amber-400 text-lg">{avg ? (Number(avg)/100).toFixed(1) : "—"} ★</div><div className="text-xs text-gray-500">{biz.reviewCount.toString()} reviews</div></div></div>
            <div className="bg-gray-800/50 rounded-xl p-3 space-y-2">
              <div className="flex gap-1">{[1,2,3,4,5].map(n=><button key={n} onClick={()=>setRating(n)} className={`text-2xl ${n<=rating?"text-amber-400":"text-gray-600"}`}>★</button>)}</div>
              <textarea value={text} onChange={e=>setText(e.target.value)} rows={2} placeholder="Your review..." className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none resize-none" />
              <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"review",args:[BigInt(viewId),rating,text],value:parseEther("0.1")})} disabled={!isConnected||busy||!text} className="w-full py-2 bg-amber-500 text-black font-bold rounded-lg hover:bg-amber-400 disabled:opacity-40 text-sm">{busy?"...":"Post Review (0.1 USDC stake, refunded)"}</button>
            </div>
            {revs && revs.length > 0 && <div className="space-y-2">{revs.slice().reverse().map(id => <ReviewRow key={id.toString()} id={id} />)}</div>}
          </div>}
        </div>}
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-amber-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}
