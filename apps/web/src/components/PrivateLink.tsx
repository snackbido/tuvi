import { useId, useState } from 'react';

export default function PrivateLink({ url }: { url: string }) {
  const id = useId();
  const [daChep, setDaChep] = useState(false);
  return (
    <div className="private-link">
      <label htmlFor={id}>Liên kết riêng của bạn. Hãy lưu lại để đọc trên máy khác; ai có liên kết này đều đọc được.</label>
      <div className="private-link-row">
        <input className="input" id={id} readOnly value={url} onFocus={(e) => e.target.select()} />
        <button type="button" className="button button-quiet" onClick={() => navigator.clipboard.writeText(url).then(() => setDaChep(true), () => setDaChep(false))}>
          {daChep ? 'Đã chép' : 'Chép'}
        </button>
      </div>
    </div>
  );
}
