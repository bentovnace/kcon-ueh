import { Router } from 'express';
import type { KconService } from '../services/kconService.js';

export function createActivityRoutes(service: KconService): Router {
  const router = Router();

  router.get('/', (req, res) => {
    const activities = service.listActivities({
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      drlGroupId:
        typeof req.query.drlGroupId === 'string' ? req.query.drlGroupId : undefined,
      topic: typeof req.query.topic === 'string' ? req.query.topic : undefined,
      includeCompletedDrl:
        typeof req.query.includeCompletedDrl === 'string'
          ? req.query.includeCompletedDrl
          : undefined,
      eligibleOnly:
        typeof req.query.eligibleOnly === 'string' ? req.query.eligibleOnly : undefined,
      semester: typeof req.query.semester === 'string' ? req.query.semester : undefined,
      drsStatus: typeof req.query.drsStatus === 'string' ? req.query.drsStatus : undefined,
      unitCode: typeof req.query.unitCode === 'string' ? req.query.unitCode : undefined,
      criteriaCode:
        typeof req.query.criteriaCode === 'string' ? req.query.criteriaCode : undefined,
      greenCampusOnly:
        typeof req.query.greenCampusOnly === 'string'
          ? req.query.greenCampusOnly
          : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
    });
    res.json({ activities, total: activities.length });
  });

  router.post('/', (req, res) => {
    const result = service.createActivity(req.body === undefined ? {} : req.body);
    res.status(201).json(result);
  });

  router.patch('/:id', (req, res) => {
    res.json(service.updateActivity(req.params.id, req.body === undefined ? {} : req.body));
  });

  router.delete('/:id', (req, res) => {
    res.json(service.deleteActivity(req.params.id));
  });

  router.post('/:id/commit', (req, res) => {
    res.json(service.commitActivity(req.params.id));
  });

  router.post('/:id/skip', (req, res) => {
    res.json(service.skipActivity(req.params.id));
  });

  router.post('/:id/restore', (req, res) => {
    res.json(service.restoreActivity(req.params.id));
  });

  router.post('/:id/register', (req, res) => {
    res.json(service.registerActivity(req.params.id));
  });

  router.post('/:id/deadline-push', (req, res) => {
    res.status(201).json(service.emitDeadlinePush(req.params.id));
  });

  return router;
}
