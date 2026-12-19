import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AuthenticatedUser, CurrentUser } from "../auth/authenticated-user.decorator";
import { RequirePermission } from "../rbac/permission.guard";
import { AgentsService } from "./agents.service";
import { AddLeadActivityDto, CreateAgentTaskDto, CreateLeadDto, FollowUpsQueryDto, UpdateAgentTaskDto, UpdateLeadDto } from "./dto/agent.dto";

@Controller("agent")
@ApiTags("Sales agents")
export class AgentsController {
  constructor(private readonly agents: AgentsService) {}

  @Get("leads") @RequirePermission("agent.leads")
  list(@CurrentUser() user: AuthenticatedUser) { return this.agents.list(user); }

  @Get("follow-ups") @RequirePermission("agent.leads")
  followUps(@CurrentUser() user: AuthenticatedUser, @Query() query: FollowUpsQueryDto) { return this.agents.followUps(user, query.offset); }

  @Get("tasks") @RequirePermission("agent.leads")
  tasks(@CurrentUser() user: AuthenticatedUser) { return this.agents.tasks(user); }

  @Patch("tasks/:taskId") @RequirePermission("agent.leads")
  updateTask(@CurrentUser() user: AuthenticatedUser, @Param("taskId", ParseUUIDPipe) id: string, @Body() body: UpdateAgentTaskDto) { return this.agents.updateTask(user, id, body); }

  @Post("leads") @RequirePermission("agent.leads")
  create(@CurrentUser() user: AuthenticatedUser, @Body() body: CreateLeadDto) { return this.agents.create(user, body); }

  @Get("leads/:leadId") @RequirePermission("agent.leads")
  get(@CurrentUser() user: AuthenticatedUser, @Param("leadId", ParseUUIDPipe) id: string) { return this.agents.get(user, id); }

  @Patch("leads/:leadId") @RequirePermission("agent.leads")
  update(@CurrentUser() user: AuthenticatedUser, @Param("leadId", ParseUUIDPipe) id: string, @Body() body: UpdateLeadDto) {
    return this.agents.update(user, id, body);
  }

  @Post("leads/:leadId/activities") @RequirePermission("agent.leads")
  activity(@CurrentUser() user: AuthenticatedUser, @Param("leadId", ParseUUIDPipe) id: string, @Body() body: AddLeadActivityDto) {
    return this.agents.activity(user, id, body);
  }

  @Get("performance") @RequirePermission("agent.leads")
  performance(@CurrentUser() user: AuthenticatedUser) { return this.agents.performance(user); }
}

@Controller("admin/agents")
@ApiTags("Admin: sales agents")
export class AdminAgentsController {
  constructor(private readonly agents: AgentsService) {}

  @Get("leads") @RequirePermission("agent.oversee")
  leads() { return this.agents.adminLeads(); }

  @Post("tasks") @RequirePermission("agent.oversee")
  createTask(@CurrentUser() user: AuthenticatedUser, @Body() body: CreateAgentTaskDto) { return this.agents.createTask(user, body); }
}
