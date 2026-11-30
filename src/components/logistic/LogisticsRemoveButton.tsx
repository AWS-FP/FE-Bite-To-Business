import Button from '@/components/common/Button';
import { Trash2 } from 'lucide-react';

export default function LogisticsRemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
    return (
        <Button type="button" title={label} aria-label={label} onClick={onClick}
            variant="dangerOutline" size="icon">
            <Trash2 size={17} aria-hidden="true" />
        </Button>
    );
}
