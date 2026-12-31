import { useProjectStore } from '../store/projectStore';
import { dismissNotice, useNotice } from './notice';

export function NoticeBar() {
  const notice = useNotice((state) => state.notice);
  const project = useProjectStore((state) => state.project);
  const undo = useProjectStore((state) => state.undo);
  return (
    <div className="notice-area" role="status">
      {notice && (
        <div className="notice">
          <span>{notice.text}</span>
          {notice.undoableWhile === project && (
            <button
              type="button"
              onClick={() => {
                undo();
                dismissNotice();
              }}
            >
              Desfazer
            </button>
          )}
          <button type="button" aria-label="Fechar aviso" onClick={dismissNotice}>
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
