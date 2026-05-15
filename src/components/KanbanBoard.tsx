'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Edit } from 'lucide-react';

interface Deal {
  id: string;
  title: string;
  value: number;
  stage: string;
  probability: number;
  company?: { name: string } | null;
  contact?: { firstName: string; lastName: string } | null;
}

interface Stage {
  id: string;
  name: string;
  color: string;
}

interface KanbanBoardProps {
  deals: Deal[];
  stages: Stage[];
}

export default function KanbanBoard({ deals, stages }: KanbanBoardProps) {
  const [dealsState, setDealsState] = useState(deals);

  const handleDragStart = (e: React.DragEvent, dealId: string) => {
    e.dataTransfer.setData('dealId', dealId);
  };

  const handleDrop = async (e: React.DragEvent, stage: string) => {
    e.preventDefault();
    const dealId = e.dataTransfer.getData('dealId');
    
    try {
      await fetch(`/api/deals/${dealId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage }),
      });
      
      setDealsState((prev) =>
        prev.map((deal) =>
          deal.id === dealId ? { ...deal, stage } : deal
        )
      );
    } catch (error) {
      console.error(error);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {stages.map((stage) => {
        const stageDeals = dealsState.filter((deal) => deal.stage === stage.id);
        const totalValue = stageDeals.reduce((sum, deal) => sum + deal.value, 0);

        return (
          <div
            key={stage.id}
            className="flex-shrink-0 w-72 bg-gray-100 rounded-xl p-4"
            onDrop={(e) => handleDrop(e, stage.id)}
            onDragOver={handleDragOver}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${stage.color}`} />
                <h3 className="font-semibold text-sm">{stage.name}</h3>
              </div>
              <span className="text-xs text-gray-500">{stageDeals.length}</span>
            </div>

            <div className="space-y-3">
              {stageDeals.map((deal) => (
                <div
                  key={deal.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, deal.id)}
                  className="bg-white rounded-lg p-4 shadow-sm cursor-move hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-medium text-sm flex-1 mr-2">{deal.title}</h4>
                    <Link
                      href={`/deals/${deal.id}/edit`}
                      className="p-1 hover:bg-gray-100 rounded flex-shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Edit className="w-3 h-3 text-gray-400" />
                    </Link>
                  </div>
                  <div className="text-lg font-bold text-primary-600 mb-2">
                    {deal.value.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}
                  </div>
                  {deal.company && (
                    <div className="text-xs text-gray-500 mb-1">{deal.company.name}</div>
                  )}
                  {deal.contact && (
                    <div className="text-xs text-gray-500">
                      {deal.contact.firstName} {deal.contact.lastName}
                    </div>
                  )}
                  <div className="mt-2 text-xs text-gray-400">
                    {deal.probability}% probabilité
                  </div>
                </div>
              ))}
            </div>

            {stageDeals.length > 0 && (
              <div className="mt-4 pt-3 border-t border-gray-200 text-xs text-gray-500">
                Total: {totalValue.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
