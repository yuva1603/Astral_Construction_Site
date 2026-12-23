import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { closeEnquiryModal } from '../../store/enquirySlice';
import EnquiryForm from '../ui/EnquiryForm';

export const EnquiryModal = () => {
  const dispatch = useDispatch();
  const { isOpen, selectedProjectName } = useSelector((state) => state.enquiry);
  const ref = useRef(null);
  const close = () => dispatch(closeEnquiryModal());

  useEffect(() => {
    const dialog = ref.current;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
    document.documentElement.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.documentElement.style.overflow = ''; };
  }, [isOpen]);

  return (
    <dialog ref={ref} className="sheet w-[min(46rem,calc(100vw-2rem))]" aria-labelledby="enquiry-title" onClose={close} onClick={(e) => e.target === ref.current && close()}>
      <div data-lenis-prevent className="bg-foam text-ink rounded-md max-h-[calc(100svh-2rem)] overflow-y-auto p-6 sm:p-10">
        <div className="flex items-start justify-between gap-6 mb-7">
          <h2 id="enquiry-title" className="display d-lg">Ask us about a home</h2>
          <button type="button" onClick={close} aria-label="Close" className="grid place-items-center size-11 shrink-0 rounded border border-line hover:bg-ink hover:text-foam transition-colors"><X size={20} /></button>
        </div>
        {isOpen && <EnquiryForm topic={selectedProjectName || undefined} type={selectedProjectName ? 'brochure' : 'general'} />}
      </div>
    </dialog>
  );
};

export default EnquiryModal;
