import type { Attorney } from "@/lib/types";
import { stateNames, firstStates, slug } from "@/lib/states";
export default function StateCards({ rows }: { rows: Attorney[] }) {
  return (
    <div className="stategrid">
      {firstStates.map((c) => {
        const n = rows.filter((r) => r.stateCode === c).length;
        return (
          <a
            className="statecard"
            key={c}
            href={"/" + slug(stateNames[c]) + "/"}
          >
            <div className="maparea">
              <img src={"/maps/" + c + ".svg"} alt="" width="112" height="70" />
            </div>
            <h3>{stateNames[c]}</h3>
            <span>
              {n} {n === 1 ? "attorney" : "attorneys"} listed
            </span>
          </a>
        );
      })}
    </div>
  );
}
