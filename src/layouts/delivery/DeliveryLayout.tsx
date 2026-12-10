import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import DeliverySidebar from '../../components/delivery/DeliverySidebar';
import DeliveryTopbar from '../../components/delivery/DeliveryTopbar';
import { DeliveryProvider } from '../../components/delivery/DeliveryModel';
import '../../components/delivery/delivery.css';

function DeliveryWorkspace() {
    const [open, setOpen] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);
    return <div className={`dl-workspace ${isCollapsed ? 'is-collapsed' : ''}`}>
        <DeliverySidebar open={open} onClose={() => setOpen(false)} isCollapsed={isCollapsed} onToggleCollapse={() => setIsCollapsed(!isCollapsed)}/>
        <div className="dl-content-wrap"><DeliveryTopbar onOpenMenu={() => setOpen(true)}/>
            <main id="delivery-main" className="dl-main"><Outlet/></main>
        </div>
    </div>;
}

export default function DeliveryLayout() {
    return <DeliveryProvider><DeliveryWorkspace/></DeliveryProvider>;
}
